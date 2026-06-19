using MedSlot.Dtos;
using MedSlot.Models;
using MedSlot.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace MedSlot.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(IUserService userService, ITokenService tokenService) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login([FromBody] LoginRequest request)
    {
        try
        {
            var user = await userService.ValidateCredentialsAsync(request.Email, request.Password);
            if (user is null)
                return Unauthorized(new ErrorResponse(401, "Invalid email or password."));

            var token = tokenService.CreateToken(user);
            return Ok(new LoginResponse(token));
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }

    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<ActionResult<LoginResponse>> Register([FromBody] RegisterRequest request)
    {
        try
        {
            var user = await userService.RegisterAsync(request);
            var token = tokenService.CreateToken(user);
            return Ok(new LoginResponse(token));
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

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserResponse>> GetMe()
    {
        try
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userIdClaim is null || !Guid.TryParse(userIdClaim, out var userId))
                return Unauthorized(new ErrorResponse(401, "Invalid token."));

            var user = await userService.GetByIdAsync(userId);
            if (user is null)
                return NotFound(new ErrorResponse(404, "User not found."));

            return Ok(new UserResponse(
                user.Id,
                user.Email,
                user.Name,
                user.Phone,
                user.Role.ToString()
            ));
        }
        catch (Exception)
        {
            return StatusCode(500, new ErrorResponse(500, "An unexpected error occurred."));
        }
    }
}
