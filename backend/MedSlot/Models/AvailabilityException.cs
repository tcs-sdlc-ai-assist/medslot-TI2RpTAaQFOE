using System.ComponentModel.DataAnnotations.Schema;

namespace MedSlot.Models;

public class AvailabilityException
{
    public Guid Id { get; set; }

    public Guid ClinicianId { get; set; }

    public DateTime Date { get; set; }

    public bool IsBlocked { get; set; }

    public TimeSpan? StartTime { get; set; }

    public TimeSpan? EndTime { get; set; }

    [ForeignKey(nameof(ClinicianId))]
    public virtual Clinician? Clinician { get; set; }
}
