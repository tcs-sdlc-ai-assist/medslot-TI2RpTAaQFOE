using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MedSlot.Models;

public class ClinicConfig
{
    public Guid Id { get; set; }

    public Guid ClinicId { get; set; }

    [Required]
    public string Settings { get; set; } = string.Empty;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(ClinicId))]
    public virtual Clinic? Clinic { get; set; }
}
