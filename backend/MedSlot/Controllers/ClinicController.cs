using MedSlot.Dtos;
using MedSlot.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace MedSlot.Controllers;

[ApiController]
[Route("api/v1/clinic")]
[Authorize]
public class ClinicController(
    IAppointmentService appointmentService,
    IClinicConfigService clinicConfigService) : ControllerBase
{
    private Guid? GetUserId()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return claim is not null && Guid.TryParse(claim, out var id) ? id : null;
    }

    [HttpGet("appointments")]
    public async Task<ActionResult<PaginatedResponse<DashboardAppointmentResponse>>> GetClinicAppointments(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        try
        {
            var userId = GetUserId();
            if (userId is null)
                return Unauthorized(new ErrorResponse(401, "Invalid token."));

            // Use the authenticated user's ID as the clinic identifier;
            // in a production system this would resolve to the user's associated clinic.
            var clinicId = userId.Value;

            var result = await appointmentService.GetByClinicAsync(clinicId, page, pageSize);
            return Ok(result);
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [HttpGet("config")]
    public async Task<ActionResult<ClinicConfigResponse>> GetConfig()
    {
        try
        {
            var userId = GetUserId();
            if (userId is null)
                return Unauthorized(new ErrorResponse(401, "Invalid token."));

            var clinicId = userId.Value;

            var config = await clinicConfigService.GetAsync(clinicId);
            if (config is null)
                return NotFound(new ErrorResponse(404, "Clinic configuration not found."));

            return Ok(config);
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [HttpPatch("config")]
    public async Task<ActionResult<ClinicConfigResponse>> UpdateConfig([FromBody] ClinicConfigUpdateRequest request)
    {
        try
        {
            var userId = GetUserId();
            if (userId is null)
                return Unauthorized(new ErrorResponse(401, "Invalid token."));

            var clinicId = userId.Value;

            var config = await clinicConfigService.UpdateAsync(clinicId, request);
            return Ok(config);
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new ErrorResponse(404, "Clinic configuration not found."));
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }
}
