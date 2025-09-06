import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router";
import { Role, ROLES } from "@/convex/schema";
import { useEffect } from "react";

export function RoleProtected({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole: Role | Role[];
}) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      if (!user?.role || !roles.includes(user.role as Role)) {
        navigate("/dashboard"); // Or a dedicated "unauthorized" page
      }
    }
  }, [isLoading, isAuthenticated, user, navigate, roles]);

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin " />
      </div>
    );
  }

  if (!user.role || !roles.includes(user.role as Role)) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="h-12 w-12 animate-spin " />
        </div>
    );
  }

  return <>{children}</>;
}
