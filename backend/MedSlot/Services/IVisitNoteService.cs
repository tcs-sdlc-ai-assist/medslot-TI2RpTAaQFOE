using MedSlot.Dtos;

namespace MedSlot.Services;

public interface IVisitNoteService
{
    Task<VisitNoteResponse> AddAsync(Guid appointmentId, string createdBy, VisitNoteRequest request);
    Task<VisitNoteResponse?> GetByAppointmentAsync(Guid appointmentId);
}
