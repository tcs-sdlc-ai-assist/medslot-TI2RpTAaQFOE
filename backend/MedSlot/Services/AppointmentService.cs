using MedSlot.Data;
using MedSlot.Dtos;
using MedSlot.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MedSlot.Services;

public class AppointmentService(AppDbContext context, ILogger<AppointmentService> logger) : IAppointmentService
{
    public async Task<AppointmentResponse> BookAsync(Guid patientId, BookAppointmentRequest request)
    {
        var slotTaken = await context.Appointments.AnyAsync(a =>
            a.ClinicianId == request.ClinicianId &&
            a.StartUtc == request.StartUtc &&
            a.Status != AppointmentStatus.Cancelled);

        if (slotTaken)
        {
            throw new InvalidOperationException("Slot conflict: the requested time slot is already booked.");
        }

        var appointment = new Appointment
        {
            Id = Guid.NewGuid(),
            PatientId = patientId,
            ClinicianId = request.ClinicianId,
            ServiceId = request.ServiceId,
            StartUtc = request.StartUtc,
            Status = AppointmentStatus.Scheduled,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        context.Appointments.Add(appointment);

        context.AuditEntries.Add(new AuditEntry
        {
            Id = Guid.NewGuid(),
            ActorId = patientId.ToString(),
            Action = "Booked",
            Entity = nameof(Appointment),
            EntityId = appointment.Id.ToString(),
            AtUtc = DateTime.UtcNow,
            Details = $"Patient {patientId} booked appointment with clinician {request.ClinicianId} at {request.StartUtc:O}"
        });

        try
        {
            await context.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException ex)
        {
            logger.LogWarning(ex, "Concurrency conflict while booking appointment for patient {PatientId}", patientId);
            throw new InvalidOperationException("Slot conflict: another booking was made for this time slot. Please try again.", ex);
        }

        var saved = await context.Appointments
            .Include(a => a.Clinician)
                .ThenInclude(c => c!.User)
            .Include(a => a.Service)
            .AsNoTracking()
            .FirstAsync(a => a.Id == appointment.Id);

        return MapToAppointmentResponse(saved);
    }

    public async Task<AppointmentResponse> RescheduleAsync(Guid appointmentId, Guid userId, RescheduleRequest request)
    {
        var appointment = await context.Appointments
            .FirstOrDefaultAsync(a => a.Id == appointmentId);

        if (appointment is null)
        {
            throw new KeyNotFoundException($"Appointment {appointmentId} not found.");
        }

        if (appointment.PatientId != userId)
        {
            throw new UnauthorizedAccessException("You do not have permission to reschedule this appointment.");
        }

        if (appointment.Status != AppointmentStatus.Scheduled && appointment.Status != AppointmentStatus.Confirmed)
        {
            throw new InvalidOperationException($"Cannot reschedule an appointment with status '{appointment.Status}'.");
        }

        var slotTaken = await context.Appointments.AnyAsync(a =>
            a.ClinicianId == appointment.ClinicianId &&
            a.StartUtc == request.NewStartUtc &&
            a.Status != AppointmentStatus.Cancelled &&
            a.Id != appointmentId);

        if (slotTaken)
        {
            throw new InvalidOperationException("Slot conflict: the requested time slot is already booked.");
        }

        appointment.StartUtc = request.NewStartUtc;
        appointment.UpdatedAt = DateTime.UtcNow;

        context.AuditEntries.Add(new AuditEntry
        {
            Id = Guid.NewGuid(),
            ActorId = userId.ToString(),
            Action = "Rescheduled",
            Entity = nameof(Appointment),
            EntityId = appointment.Id.ToString(),
            AtUtc = DateTime.UtcNow,
            Details = $"Appointment rescheduled to {request.NewStartUtc:O}"
        });

        try
        {
            await context.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException ex)
        {
            logger.LogWarning(ex, "Concurrency conflict while rescheduling appointment {AppointmentId}", appointmentId);
            throw new InvalidOperationException("Slot conflict: the appointment was modified by another request. Please try again.", ex);
        }

        var updated = await context.Appointments
            .Include(a => a.Clinician)
                .ThenInclude(c => c!.User)
            .Include(a => a.Service)
            .AsNoTracking()
            .FirstAsync(a => a.Id == appointmentId);

        return MapToAppointmentResponse(updated);
    }

    public async Task CancelAsync(Guid appointmentId, Guid userId)
    {
        var appointment = await context.Appointments
            .FirstOrDefaultAsync(a => a.Id == appointmentId);

        if (appointment is null)
        {
            throw new KeyNotFoundException($"Appointment {appointmentId} not found.");
        }

        if (appointment.PatientId != userId)
        {
            throw new UnauthorizedAccessException("You do not have permission to cancel this appointment.");
        }

        appointment.Status = AppointmentStatus.Cancelled;
        appointment.UpdatedAt = DateTime.UtcNow;

        context.AuditEntries.Add(new AuditEntry
        {
            Id = Guid.NewGuid(),
            ActorId = userId.ToString(),
            Action = "Cancelled",
            Entity = nameof(Appointment),
            EntityId = appointment.Id.ToString(),
            AtUtc = DateTime.UtcNow,
            Details = $"Appointment cancelled by user {userId}"
        });

        await context.SaveChangesAsync();
    }

    public async Task<PaginatedResponse<DashboardAppointmentResponse>> GetByPatientAsync(Guid patientId, int page, int pageSize)
    {
        var baseQuery = context.Appointments
            .Where(a => a.PatientId == patientId)
            .OrderByDescending(a => a.StartUtc)
            .AsNoTracking();

        var total = await baseQuery.CountAsync();

        var items = await baseQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Include(a => a.Clinician)
                .ThenInclude(c => c!.User)
            .Include(a => a.Patient)
            .Include(a => a.Service)
            .ToListAsync();

        var mapped = items.Select(MapToDashboardResponse).ToList();

        return new PaginatedResponse<DashboardAppointmentResponse>(mapped, total, page, pageSize);
    }

    public async Task<PaginatedResponse<DashboardAppointmentResponse>> GetByClinicAsync(Guid clinicId, int page, int pageSize)
    {
        var baseQuery = context.Appointments
            .Where(a => a.Clinician != null && a.Clinician.ClinicId == clinicId)
            .OrderByDescending(a => a.StartUtc)
            .AsNoTracking();

        var total = await baseQuery.CountAsync();

        var items = await baseQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Include(a => a.Clinician)
                .ThenInclude(c => c!.User)
            .Include(a => a.Patient)
            .Include(a => a.Service)
            .ToListAsync();

        var mapped = items.Select(MapToDashboardResponse).ToList();

        return new PaginatedResponse<DashboardAppointmentResponse>(mapped, total, page, pageSize);
    }

    private static AppointmentResponse MapToAppointmentResponse(Appointment a)
    {
        return new AppointmentResponse(
            a.Id,
            a.PatientId,
            a.ClinicianId,
            a.ServiceId,
            a.StartUtc,
            a.Status,
            a.PaymentId,
            a.CreatedAt,
            a.Clinician?.User?.Name,
            a.Service?.Name
        );
    }

    private static DashboardAppointmentResponse MapToDashboardResponse(Appointment a)
    {
        return new DashboardAppointmentResponse(
            a.Id,
            a.StartUtc,
            a.Status,
            a.Clinician?.User?.Name ?? string.Empty,
            a.Service?.Name ?? string.Empty,
            a.Patient?.Name ?? string.Empty,
            a.Service?.Price ?? 0m
        );
    }
}
