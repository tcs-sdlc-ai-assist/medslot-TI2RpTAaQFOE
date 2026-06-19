using MedSlot.Data;
using MedSlot.Dtos;
using MedSlot.Models;
using Microsoft.EntityFrameworkCore;

namespace MedSlot.Services;

public class ReviewService(AppDbContext context) : IReviewService
{
    public async Task<ReviewResponse> SubmitAsync(Guid appointmentId, Guid patientId, ReviewRequest request)
    {
        var appointment = await context.Appointments
            .FirstOrDefaultAsync(a => a.Id == appointmentId)
            ?? throw new InvalidOperationException("Appointment not found.");

        if (appointment.PatientId != patientId)
            throw new InvalidOperationException("Appointment does not belong to this patient.");

        if (appointment.Status != AppointmentStatus.Completed)
            throw new InvalidOperationException("Only completed appointments can be reviewed.");

        var existingReview = await context.Reviews
            .AnyAsync(r => r.AppointmentId == appointmentId);

        if (existingReview)
            throw new InvalidOperationException("A review already exists for this appointment.");

        var isModerated = false;

        // Basic moderation: flag reviews with very short comments
        if (request.Comment.Length < 10)
            isModerated = true;

        var review = new Review
        {
            Id = Guid.NewGuid(),
            AppointmentId = appointmentId,
            PatientId = patientId,
            ClinicianId = appointment.ClinicianId,
            Rating = request.Rating,
            Comment = request.Comment,
            IsModerated = isModerated,
            CreatedAt = DateTime.UtcNow
        };

        context.Reviews.Add(review);

        // Update clinician's AverageRating and ReviewCount
        var clinician = await context.Clinicians
            .FirstOrDefaultAsync(c => c.Id == appointment.ClinicianId)
            ?? throw new InvalidOperationException("Clinician not found.");

        var totalRating = clinician.AverageRating * clinician.ReviewCount;
        clinician.ReviewCount += 1;
        clinician.AverageRating = (totalRating + request.Rating) / clinician.ReviewCount;

        await context.SaveChangesAsync();

        // Load patient for the response
        var patient = await context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == patientId);

        return new ReviewResponse(
            review.Id,
            review.AppointmentId,
            review.PatientId,
            review.ClinicianId,
            review.Rating,
            review.Comment,
            review.IsModerated,
            review.CreatedAt,
            patient?.Name
        );
    }

    public async Task<List<ReviewResponse>> GetByClinicianAsync(Guid clinicianId)
    {
        var reviews = await context.Reviews
            .AsNoTracking()
            .Include(r => r.Patient)
            .Where(r => r.ClinicianId == clinicianId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return reviews.Select(r => new ReviewResponse(
            r.Id,
            r.AppointmentId,
            r.PatientId,
            r.ClinicianId,
            r.Rating,
            r.Comment,
            r.IsModerated,
            r.CreatedAt,
            r.Patient?.Name
        )).ToList();
    }
}
