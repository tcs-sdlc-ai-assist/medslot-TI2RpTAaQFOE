using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MedSlot.Models;

public class VisitNote
{
    public Guid Id { get; set; }

    public Guid AppointmentId { get; set; }

    [Required]
    public string Body { get; set; } = string.Empty;

    [Required]
    [StringLength(200)]
    public string CreatedBy { get; set; } = string.Empty;

    public string? Attachments { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(AppointmentId))]
    public virtual Appointment? Appointment { get; set; }
}
