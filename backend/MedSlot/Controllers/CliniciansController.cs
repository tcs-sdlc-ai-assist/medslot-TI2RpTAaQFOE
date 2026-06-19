using MedSlot.Dtos;
using MedSlot.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace MedSlot.Controllers;

[ApiController]
[Route("api/v1/clinicians")]
public class CliniciansController(IClinicianService clinicianService, IReviewService reviewService) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult<List<ClinicianResponse>>> Search([FromQuery] ClinicianSearchRequest query)
    {
        try
        {
            var results = await clinicianService.SearchAsync(
                query.Specialty,
                query.Location,
                query.Language,
                query.MinFee,
                query.MaxFee
            );
            return Ok(results);
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [AllowAnonymous]
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ClinicianResponse>> GetById(Guid id)
    {
        try
        {
            var clinician = await clinicianService.GetByIdAsync(id);
            if (clinician is null)
                return NotFound(new ErrorResponse(404, "Clinician not found."));

            return Ok(clinician);
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [AllowAnonymous]
    [HttpGet("{id:guid}/slots")]
    public async Task<ActionResult<List<SlotResponse>>> GetSlots(Guid id, [FromQuery] DateTime date)
    {
        try
        {
            var slots = await clinicianService.GetSlotsAsync(id, date);
            return Ok(slots);
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [AllowAnonymous]
    [HttpGet("{id:guid}/reviews")]
    public async Task<ActionResult<List<ReviewResponse>>> GetReviews(Guid id)
    {
        try
        {
            var reviews = await reviewService.GetByClinicianAsync(id);
            return Ok(reviews);
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }
}
