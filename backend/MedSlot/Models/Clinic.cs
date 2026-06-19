using System.ComponentModel.DataAnnotations;

namespace MedSlot.Models;

public class Clinic
{
    public Guid Id { get; set; }

    [Required]
    [StringLength(300)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [StringLength(500)]
    public string Address { get; set; } = string.Empty;

    [Required]
    [StringLength(100)]
    public string Timezone { get; set; } = string.Empty;

    [Required]
    public string WorkingHours { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public virtual ICollection<Clinician>? Clinicians { get; set; }

    public virtual ICollection<Service>? Services { get; set; }
}
