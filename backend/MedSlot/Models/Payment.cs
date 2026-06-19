using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace MedSlot.Models;

public enum PaymentStatus
{
    Pending,
    Succeeded,
    Failed
}

public class Payment
{
    public Guid Id { get; set; }

    public Guid AppointmentId { get; set; }

    [Precision(18, 2)]
    public decimal Amount { get; set; }

    [Required]
    [StringLength(10)]
    public string Currency { get; set; } = string.Empty;

    public PaymentStatus Status { get; set; }

    [Required]
    [StringLength(100)]
    public string Gateway { get; set; } = string.Empty;

    [Required]
    [StringLength(500)]
    public string IntentId { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(AppointmentId))]
    public virtual Appointment? Appointment { get; set; }
}
