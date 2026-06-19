using MedSlot.Models;

namespace MedSlot.Services;

public interface ITokenService
{
    string CreateToken(User user);
}
