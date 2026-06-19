using MedSlot.Dtos;
using MedSlot.Models;

namespace MedSlot.Services;

public interface IUserService
{
    Task<User?> ValidateCredentialsAsync(string email, string password);
    Task<User> RegisterAsync(RegisterRequest request);
    Task<User?> GetByIdAsync(Guid id);
}
