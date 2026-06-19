using MedSlot.Data;
using MedSlot.Dtos;
using MedSlot.Models;
using Microsoft.EntityFrameworkCore;

namespace MedSlot.Services;

public class ClinicianService(AppDbContext context) : IClinicianService
{
    public async Task<List<ClinicianResponse>> SearchAsync(
        string? specialty,
        string? location,
        string? language,
        decimal? minFee,
        decimal? maxFee)
    {
        var query = context.Clinicians
            .Include(c => c.User)
            .Include(c => c.Clinic)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(specialty))
        {
            var term = specialty.Trim();
            query = query.Where(c => c.Specialty.ToLower().Contains(term.ToLower()));
        }

        if (!string.IsNullOrWhiteSpace(location))
        {
            var term = location.Trim();
            query = query.Where(c => c.Clinic != null && c.Clinic.Address.ToLower().Contains(term.ToLower()));
        }

        if (!string.IsNullOrWhiteSpace(language))
        {
            var term = language.Trim();
            query = query.Where(c => c.Languages.ToLower().Contains(term.ToLower()));
        }

        if (minFee.HasValue)
        {
            query = query.Where(c => c.ConsultationFee >= minFee.Value);
        }

        if (maxFee.HasValue)
        {
            query = query.Where(c => c.ConsultationFee <= maxFee.Value);
        }

        var clinicians = await query.ToListAsync();

        return clinicians.Select(MapToResponse).ToList();
    }

    public async Task<ClinicianResponse?> GetByIdAsync(Guid id)
    {
        var clinician = await context.Clinicians
            .Include(c => c.User)
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id);

        return clinician is null ? null : MapToResponse(clinician);
    }

    public async Task<List<SlotResponse>> GetSlotsAsync(Guid clinicianId, DateTime date)
    {
        var targetDate = date.Date;
        var dayOfWeek = targetDate.DayOfWeek;

        // 1. Get clinician to find their ClinicId
        var clinician = await context.Clinicians
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == clinicianId);

        if (clinician is null)
        {
            return new List<SlotResponse>();
        }

        // 2. Get availability windows for the given day of week
        var availabilities = await context.Availabilities
            .AsNoTracking()
            .Where(a => a.ClinicianId == clinicianId && a.Weekday == dayOfWeek)
            .ToListAsync();

        if (availabilities.Count == 0)
        {
            return new List<SlotResponse>();
        }

        // 3. Get availability exceptions for that specific date
        var exceptions = await context.AvailabilityExceptions
            .AsNoTracking()
            .Where(e => e.ClinicianId == clinicianId && e.Date.Date == targetDate)
            .ToListAsync();

        // 4. Get existing non-cancelled appointments for that date
        var dayStart = targetDate;
        var dayEnd = targetDate.AddDays(1);

        var appointments = await context.Appointments
            .Include(a => a.Service)
            .AsNoTracking()
            .Where(a => a.ClinicianId == clinicianId
                && a.StartUtc >= dayStart
                && a.StartUtc < dayEnd
                && a.Status != AppointmentStatus.Cancelled)
            .ToListAsync();

        // 5. Get service duration from the clinician's clinic services (default 30 min)
        var serviceDuration = await context.Services
            .AsNoTracking()
            .Where(s => s.ClinicId == clinician.ClinicId)
            .Select(s => s.DurationMin)
            .FirstOrDefaultAsync();

        var slotDurationMinutes = serviceDuration > 0 ? serviceDuration : 30;

        // 6. Build the list of available time windows from availability entries
        var availableWindows = availabilities
            .Select(a => (Start: a.StartTime, End: a.EndTime))
            .OrderBy(w => w.Start)
            .ToList();

        // 7. Subtract blocked exceptions from available windows
        var blockedExceptions = exceptions
            .Where(e => e.IsBlocked)
            .ToList();

        var openWindows = new List<(TimeSpan Start, TimeSpan End)>();

        foreach (var window in availableWindows)
        {
            var segments = new List<(TimeSpan Start, TimeSpan End)> { window };

            foreach (var blocked in blockedExceptions)
            {
                var blockStart = blocked.StartTime ?? TimeSpan.Zero;
                var blockEnd = blocked.EndTime ?? new TimeSpan(23, 59, 59);

                var newSegments = new List<(TimeSpan Start, TimeSpan End)>();

                foreach (var seg in segments)
                {
                    // No overlap
                    if (blockEnd <= seg.Start || blockStart >= seg.End)
                    {
                        newSegments.Add(seg);
                        continue;
                    }

                    // Left remainder
                    if (blockStart > seg.Start)
                    {
                        newSegments.Add((seg.Start, blockStart));
                    }

                    // Right remainder
                    if (blockEnd < seg.End)
                    {
                        newSegments.Add((blockEnd, seg.End));
                    }
                }

                segments = newSegments;
            }

            openWindows.AddRange(segments);
        }

        // 8. Build booked time ranges from existing appointments
        var bookedRanges = appointments
            .Select(a =>
            {
                var duration = a.Service?.DurationMin ?? slotDurationMinutes;
                var start = a.StartUtc.TimeOfDay;
                var end = start.Add(TimeSpan.FromMinutes(duration));
                return (Start: start, End: end);
            })
            .ToList();

        // 9. Generate slots at service-duration intervals within open windows
        var slotDuration = TimeSpan.FromMinutes(slotDurationMinutes);
        var slots = new List<SlotResponse>();

        foreach (var window in openWindows)
        {
            var current = window.Start;

            while (current + slotDuration <= window.End)
            {
                var slotStart = current;
                var slotEnd = current + slotDuration;

                // Check if this slot overlaps with any booked appointment
                var isBooked = bookedRanges.Any(b => slotStart < b.End && slotEnd > b.Start);

                var startUtc = targetDate.Add(slotStart);
                var endUtc = targetDate.Add(slotEnd);

                slots.Add(new SlotResponse(
                    StartUtc: DateTime.SpecifyKind(startUtc, DateTimeKind.Utc),
                    EndUtc: DateTime.SpecifyKind(endUtc, DateTimeKind.Utc),
                    Available: !isBooked
                ));

                current = current.Add(slotDuration);
            }
        }

        return slots;
    }

    private static ClinicianResponse MapToResponse(Clinician c)
    {
        return new ClinicianResponse(
            Id: c.Id,
            ClinicId: c.ClinicId,
            Specialty: c.Specialty,
            Languages: c.Languages,
            ConsultationFee: c.ConsultationFee,
            Bio: c.Bio,
            AverageRating: c.AverageRating,
            ReviewCount: c.ReviewCount,
            UserName: c.User?.Name,
            UserEmail: c.User?.Email
        );
    }
}
