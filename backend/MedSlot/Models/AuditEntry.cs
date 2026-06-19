using System.ComponentModel.DataAnnotations;

namespace MedSlot.Models;

public class AuditEntry
{
    public Guid Id { get; set; }

    [Required]
    [StringLength(200)]
    public string ActorId { get; set; } = string.Empty;

    [Required]
    [StringLength(200)]
    public string Action { get; set; } = string.Empty;

    [Required]
    [StringLength(200)]
    public string Entity { get; set; } = string.Empty;

    [Required]
    [StringLength(200)]
    public string EntityId { get; set; } = string.Empty;

    public DateTime AtUtc { get; set; } = DateTime.UtcNow;

    public string? Details { get; set; }
}
