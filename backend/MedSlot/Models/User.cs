using System.ComponentModel.DataAnnotations;

namespace MedSlot.Models;

public enum UserRole
{
    Patient,
    Clinician,
    Admin,
    FrontDesk
}

public class User
{
    public Guid Id { get; set; }

    [Required]
    [StringLength(256)]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string PasswordHash { get; set; } = string.Empty;

    [Required]
    [StringLength(200)]
    public string Name { get; set; } = string.Empty;

    [StringLength(30)]
    public string Phone { get; set; } = string.Empty;

    public UserRole Role { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
