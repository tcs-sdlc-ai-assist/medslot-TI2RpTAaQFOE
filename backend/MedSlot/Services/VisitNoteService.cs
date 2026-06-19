using MedSlot.Data;
using MedSlot.Dtos;
using MedSlot.Models;
using Microsoft.EntityFrameworkCore;

namespace MedSlot.Services;

public class VisitNoteService(AppDbContext context) : IVisitNoteService
{
    public async Task<VisitNoteResponse> AddAsync(Guid appointmentId, string createdBy, VisitNoteRequest request)
    {
        var note = new VisitNote
        {
            Id = Guid.NewGuid(),
            AppointmentId = appointmentId,
            Body = request.Body,
            CreatedBy = createdBy,
            CreatedAt = DateTime.UtcNow
        };

        context.VisitNotes.Add(note);
        await context.SaveChangesAsync();

        return new VisitNoteResponse(
            note.Id,
            note.AppointmentId,
            note.Body,
            note.CreatedBy,
            note.Attachments,
            note.CreatedAt
        );
    }

    public async Task<VisitNoteResponse?> GetByAppointmentAsync(Guid appointmentId)
    {
        var note = await context.VisitNotes
            .AsNoTracking()
            .FirstOrDefaultAsync(n => n.AppointmentId == appointmentId);

        if (note is null)
            return null;

        return new VisitNoteResponse(
            note.Id,
            note.AppointmentId,
            note.Body,
            note.CreatedBy,
            note.Attachments,
            note.CreatedAt
        );
    }
}
