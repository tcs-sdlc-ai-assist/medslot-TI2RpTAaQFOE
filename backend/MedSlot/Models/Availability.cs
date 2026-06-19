using System.ComponentModel.DataAnnotations.Schema;

namespace MedSlot.Models;

public class Availability
{
    public Guid Id { get; set; }

    public Guid ClinicianId { get; set; }

    public DayOfWeek Weekday { get; set; }

    public TimeSpan StartTime { get; set; }

    public TimeSpan EndTime { get; set; }

    [ForeignKey(nameof(ClinicianId))]
    public virtual Clinician? Clinician { get; set; }
}
