using MedSlot.Data;
using MedSlot.Dtos;
using MedSlot.Models;
using Microsoft.EntityFrameworkCore;

namespace MedSlot.Services;

public class ClinicConfigService(AppDbContext context) : IClinicConfigService
{
    public async Task<ClinicConfigResponse?> GetAsync(Guid clinicId)
    {
        var config = await context.ClinicConfigs
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.ClinicId == clinicId);

        if (config is null)
            return null;

        return new ClinicConfigResponse(
            config.Id,
            config.ClinicId,
            config.Settings,
            config.UpdatedAt
        );
    }

    public async Task<ClinicConfigResponse> UpdateAsync(Guid clinicId, ClinicConfigUpdateRequest request)
    {
        var config = await context.ClinicConfigs
            .FirstOrDefaultAsync(c => c.ClinicId == clinicId);

        if (config is null)
        {
            config = new ClinicConfig
            {
                Id = Guid.NewGuid(),
                ClinicId = clinicId,
                Settings = request.Settings,
                UpdatedAt = DateTime.UtcNow
            };
            context.ClinicConfigs.Add(config);
        }
        else
        {
            config.Settings = request.Settings;
            config.UpdatedAt = DateTime.UtcNow;
        }

        await context.SaveChangesAsync();

        return new ClinicConfigResponse(
            config.Id,
            config.ClinicId,
            config.Settings,
            config.UpdatedAt
        );
    }
}
