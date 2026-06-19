using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MedSlot.Models;

public enum AppointmentStatus
{
    Scheduled,
    Confirmed,
    Completed,
    Cancelled
}

public class Appointment
{
    public Guid Id { get; set; }

    public Guid PatientId { get; set; }

    public Guid ClinicianId { get; set; }

    public Guid ServiceId { get; set; }

    public DateTime StartUtc { get; set; }

    public AppointmentStatus Status { get; set; }

    public Guid? PaymentId { get; set; }

    [Timestamp]
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(PatientId))]
    public virtual User? Patient { get; set; }

    [ForeignKey(nameof(ClinicianId))]
    public virtual Clinician? Clinician { get; set; }

    [ForeignKey(nameof(ServiceId))]
    public virtual Service? Service { get; set; }

    [ForeignKey(nameof(PaymentId))]
    public virtual Payment? Payment { get; set; }

    public virtual VisitNote? VisitNote { get; set; }

    public virtual Review? Review { get; set; }
}
