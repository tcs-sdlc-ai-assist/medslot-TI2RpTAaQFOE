using MedSlot.Data;
using MedSlot.Dtos;
using MedSlot.Models;
using Microsoft.EntityFrameworkCore;

namespace MedSlot.Services;

public class AuditService(AppDbContext context) : IAuditService
{
    public async Task LogAsync(string actorId, string action, string entity, string entityId, string? details = null)
    {
        var entry = new AuditEntry
        {
            Id = Guid.NewGuid(),
            ActorId = actorId,
            Action = action,
            Entity = entity,
            EntityId = entityId,
            AtUtc = DateTime.UtcNow,
            Details = details
        };

        context.AuditEntries.Add(entry);
        await context.SaveChangesAsync();
    }

    public async Task<PaginatedResponse<AuditLogResponse>> QueryAsync(int page, int pageSize, DateTime? from = null, DateTime? to = null)
    {
        var query = context.AuditEntries.AsNoTracking().AsQueryable();

        if (from.HasValue)
            query = query.Where(e => e.AtUtc >= from.Value);

        if (to.HasValue)
            query = query.Where(e => e.AtUtc <= to.Value);

        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(e => e.AtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(e => new AuditLogResponse(
                e.Id,
                e.ActorId,
                e.Action,
                e.Entity,
                e.EntityId,
                e.AtUtc,
                e.Details
            ))
            .ToListAsync();

        return new PaginatedResponse<AuditLogResponse>(items, total, page, pageSize);
    }
}
