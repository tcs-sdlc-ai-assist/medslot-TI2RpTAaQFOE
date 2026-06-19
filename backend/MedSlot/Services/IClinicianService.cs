using MedSlot.Dtos;

namespace MedSlot.Services;

public interface IClinicianService
{
    Task<List<ClinicianResponse>> SearchAsync(string? specialty, string? location, string? language, decimal? minFee, decimal? maxFee);
    Task<ClinicianResponse?> GetByIdAsync(Guid id);
    Task<List<SlotResponse>> GetSlotsAsync(Guid clinicianId, DateTime date);
}
