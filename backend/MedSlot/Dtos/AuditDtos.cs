namespace MedSlot.Dtos;

public record AuditLogResponse(
    Guid Id,
    string ActorId,
    string Action,
    string Entity,
    string EntityId,
    DateTime AtUtc,
    string? Details
);
