using System.Security.Claims;

namespace MicroDoc.Services
{
    public interface ICurrentUser
    {
        string Name { get; }
        string Email { get; }
    }

    public class CurrentUser : ICurrentUser
    {
        private readonly IHttpContextAccessor _accessor;

        public CurrentUser(IHttpContextAccessor accessor)
        {
            _accessor = accessor;
        }

        public string Name => _accessor.HttpContext?.User.Identity?.Name;
        public string Email => _accessor.HttpContext?.User.FindFirst(ClaimTypes.Email)?.Value;
    }
}
