using MedSlot.Dtos;

namespace MedSlot.Services;

public interface IAuditService
{
    Task LogAsync(string actorId, string action, string entity, string entityId, string? details = null);
    Task<PaginatedResponse<AuditLogResponse>> QueryAsync(int page, int pageSize, DateTime? from = null, DateTime? to = null);
}
