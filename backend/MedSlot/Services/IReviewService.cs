using MedSlot.Dtos;

namespace MedSlot.Services;

public interface IReviewService
{
    Task<ReviewResponse> SubmitAsync(Guid appointmentId, Guid patientId, ReviewRequest request);
    Task<List<ReviewResponse>> GetByClinicianAsync(Guid clinicianId);
}
