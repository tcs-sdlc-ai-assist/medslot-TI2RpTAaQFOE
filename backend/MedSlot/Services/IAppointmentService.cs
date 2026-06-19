using MedSlot.Dtos;

namespace MedSlot.Services;

public interface IAppointmentService
{
    Task<AppointmentResponse> BookAsync(Guid patientId, BookAppointmentRequest request);

    Task<AppointmentResponse> RescheduleAsync(Guid appointmentId, Guid userId, RescheduleRequest request);

    Task CancelAsync(Guid appointmentId, Guid userId);

    Task<PaginatedResponse<DashboardAppointmentResponse>> GetByPatientAsync(Guid patientId, int page, int pageSize);

    Task<PaginatedResponse<DashboardAppointmentResponse>> GetByClinicAsync(Guid clinicId, int page, int pageSize);
}
