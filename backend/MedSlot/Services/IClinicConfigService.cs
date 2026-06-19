using MedSlot.Dtos;

namespace MedSlot.Services;

public interface IClinicConfigService
{
    Task<ClinicConfigResponse?> GetAsync(Guid clinicId);
    Task<ClinicConfigResponse> UpdateAsync(Guid clinicId, ClinicConfigUpdateRequest request);
}
