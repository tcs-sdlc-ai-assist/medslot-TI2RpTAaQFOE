using System.ComponentModel.DataAnnotations;

namespace MedSlot.Dtos;

public record LoginRequest(
    [property: Required]
    [property: EmailAddress]
    string Email,

    [property: Required]
    string Password
);

public record LoginResponse(string Token);

public record RegisterRequest(
    [property: Required]
    [property: EmailAddress]
    string Email,

    [property: Required]
    [property: MinLength(6)]
    string Password,

    [property: Required]
    string Name,

    [property: Required]
    string Phone,

    [property: Required]
    string Role
);

public record UserResponse(
    Guid Id,
    string Email,
    string Name,
    string Phone,
    string Role
);

public record ErrorResponse(int Status, string Message);
