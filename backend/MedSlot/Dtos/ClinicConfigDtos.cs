using System.ComponentModel.DataAnnotations;

namespace MedSlot.Dtos;

public record ClinicConfigResponse(
    Guid Id,
    Guid ClinicId,
    string Settings,
    DateTime UpdatedAt
);

public record ClinicConfigUpdateRequest(
    [property: Required]
    string Settings
);
