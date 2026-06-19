using System.ComponentModel.DataAnnotations;

namespace MedSlot.Dtos;

public record VisitNoteRequest(
    [property: Required]
    string Body
);

public record VisitNoteResponse(
    Guid Id,
    Guid AppointmentId,
    string Body,
    string CreatedBy,
    string? Attachments,
    DateTime CreatedAt
);
