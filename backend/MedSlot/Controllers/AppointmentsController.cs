using MedSlot.Dtos;
using MedSlot.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace MedSlot.Controllers;

[ApiController]
[Route("api/v1/appointments")]
[Authorize]
public class AppointmentsController(
    IAppointmentService appointmentService,
    IVisitNoteService visitNoteService,
    IReviewService reviewService) : ControllerBase
{
    private Guid? GetUserId()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return claim is not null && Guid.TryParse(claim, out var id) ? id : null;
    }

    [HttpPost]
    public async Task<ActionResult<AppointmentResponse>> Book([FromBody] BookAppointmentRequest request)
    {
        try
        {
            var patientId = GetUserId();
            if (patientId is null)
                return Unauthorized(new ErrorResponse(401, "Invalid token."));

            var appointment = await appointmentService.BookAsync(patientId.Value, request);
            return CreatedAtAction(nameof(GetMyAppointments), null, appointment);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new ErrorResponse(409, ex.Message));
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [HttpPatch("{id:guid}")]
    public async Task<ActionResult<AppointmentResponse>> Update(Guid id, [FromBody] RescheduleRequest request)
    {
        try
        {
            var userId = GetUserId();
            if (userId is null)
                return Unauthorized(new ErrorResponse(401, "Invalid token."));

            var appointment = await appointmentService.RescheduleAsync(id, userId.Value, request);
            return Ok(appointment);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new ErrorResponse(409, ex.Message));
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new ErrorResponse(404, "Appointment not found."));
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Cancel(Guid id)
    {
        try
        {
            var userId = GetUserId();
            if (userId is null)
                return Unauthorized(new ErrorResponse(401, "Invalid token."));

            await appointmentService.CancelAsync(id, userId.Value);
            return NoContent();
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new ErrorResponse(404, "Appointment not found."));
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [HttpGet("me")]
    public async Task<ActionResult<PaginatedResponse<DashboardAppointmentResponse>>> GetMyAppointments(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        try
        {
            var patientId = GetUserId();
            if (patientId is null)
                return Unauthorized(new ErrorResponse(401, "Invalid token."));

            var result = await appointmentService.GetByPatientAsync(patientId.Value, page, pageSize);
            return Ok(result);
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [HttpPost("{id:guid}/notes")]
    public async Task<ActionResult<VisitNoteResponse>> AddNote(Guid id, [FromBody] VisitNoteRequest request)
    {
        try
        {
            var userId = GetUserId();
            if (userId is null)
                return Unauthorized(new ErrorResponse(401, "Invalid token."));

            var note = await visitNoteService.AddAsync(id, userId.Value.ToString(), request);
            return Ok(note);
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new ErrorResponse(404, "Appointment not found."));
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [HttpPost("{id:guid}/review")]
    public async Task<ActionResult<ReviewResponse>> AddReview(Guid id, [FromBody] ReviewRequest request)
    {
        try
        {
            var userId = GetUserId();
            if (userId is null)
                return Unauthorized(new ErrorResponse(401, "Invalid token."));

            var review = await reviewService.SubmitAsync(id, userId.Value, request);
            return Ok(review);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new ErrorResponse(409, ex.Message));
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new ErrorResponse(404, "Appointment not found."));
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }
}
