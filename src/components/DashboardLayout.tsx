import { ReactNode } from "react";
import { NavLink } from "@/components/NavLink";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  TrendingUp, 
  FileText, 
  Receipt, 
  Settings,
  LogOut,
  Zap,
  FolderOpen,
  BadgeIndianRupee,
  Users
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface DashboardLayoutProps {
  children: ReactNode;
}

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // Base navigation items
  const baseNavigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Orders", href: "/orders", icon: TrendingUp },
    { name: "Reports", href: "/reports", icon: FileText },
    { name: "Invoices", href: "/invoices", icon: BadgeIndianRupee },
  ];

  // Superadmin/Manager only items (main navigation)
  const adminNavigation = [
    { name: "NOC Manager", href: "/noc", icon: FileText },
  ];

  // Client admin only items
  const clientNavigation = [
    { name: "Document Requirements", href: "/documents", icon: FolderOpen },
  ];

  // Combine navigation based on role
  const navigation = [
    ...baseNavigation,
    ...(user?.role === 'superadmin' || user?.role === 'manager' ? adminNavigation : []),
    ...(user?.role === 'admin' ? clientNavigation : []),
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-50 w-72 bg-sidebar border-r border-sidebar-border">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 p-6 border-b border-sidebar-border">
            <div className="w-10 h-10 bg-sidebar-primary rounded-lg flex items-center justify-center">
              <Zap className="w-6 h-6 text-sidebar-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-sidebar-foreground">KVK Power Trading</h1>
              <p className="text-xs text-sidebar-foreground/70">
                {user?.role === 'superadmin' ? 'Super Admin' : 
                 user?.role === 'manager' ? 'Manager' : 'Admin'}
                {user?.clientId && ` - ${user.clientId}`}
              </p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {navigation.map((item) => (
              <NavLink
                key={item.name}
                to={item.href}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
              >
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
              </NavLink>
            ))}

            {/* User Registration - Only for superadmin/manager, placed last under border */}
            {(user?.role === 'superadmin' || user?.role === 'manager') && (
              <div className="pt-4 border-t border-sidebar-border mt-4">
                <NavLink
                  to="/user-registration"
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                  activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                >
                  <Users className="w-5 h-5" />
                  <span>Registration Form</span>
                </NavLink>
              </div>
            )}
          </nav>

          {/* Logout */}
          <div className="p-4 border-t border-sidebar-border">
            <Button
              variant="ghost"
              className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5 mr-3" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="pl-72">
        <main className="p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;