import { getSessionUser } from "@/lib/auth";
import { listPermissions } from "@/lib/permissions";
import { adminJson } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return adminJson({ user: null }, 200);
  }
  return adminJson({
    user: {
      id: user.userId,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      isEnvOwner: user.isEnvOwner,
      permissions: listPermissions(user.role),
    },
  });
}
