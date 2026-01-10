import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  BookOpen, 
  LayoutDashboard, 
  LogOut, 
  Menu, 
  GraduationCap, 
  ShieldCheck, 
  Users,
  X 
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const isAdmin = user?.role === "admin" || user?.role === "masterAdmin";
  const isMasterAdmin = user?.role === "masterAdmin";

  const navigation = [
    { name: "Home", href: "/", icon: BookOpen },
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ...(isAdmin ? [
      { name: "Admin Panel", href: "/admin", icon: ShieldCheck },
    ] : []),
    ...(isMasterAdmin ? [
      { name: "User Management", href: "/admin/users", icon: Users },
    ] : []),
  ];

  const NavContent = () => (
    <div className="flex flex-col h-full bg-card/50 backdrop-blur-sm border-r border-border">
      <div className="p-6 flex items-center gap-3">
        <div className="bg-primary/10 p-2 rounded-xl">
          <GraduationCap className="h-6 w-6 text-primary" />
        </div>
        <span className="font-display font-bold text-xl tracking-tight">QuizMaster</span>
      </div>
      
      <div className="flex-1 px-4 py-6 space-y-2">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.name} href={item.href}>
              <div
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className={`h-4 w-4 ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`} />
                {item.name}
              </div>
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-border bg-card/30">
        {user ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 px-2">
              <Avatar className="h-9 w-9 border border-border">
                <AvatarImage src={user.profileImageUrl || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  {(user.firstName || user.email?.charAt(0) || "U").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {user.firstName 
                    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}` 
                    : user.email || "User"}
                </p>
                <p className="text-xs text-muted-foreground truncate capitalize">{user.role}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" className="w-full justify-start gap-2" onClick={() => logout()}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        ) : (
          <Button className="w-full" asChild>
             <a href="/api/login">Sign In</a>
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 fixed inset-y-0 z-50">
        <NavContent />
      </aside>

      {/* Mobile Sidebar */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="shadow-md">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">
            <NavContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 lg:p-12 w-full max-w-7xl mx-auto flex flex-col min-h-screen">
         <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex-1">
            {children}
         </div>
         <footer className="mt-12 py-6 border-t border-border text-center text-sm text-muted-foreground">
           <div className="flex flex-wrap justify-center gap-4 md:gap-6">
             <Link href="/contact" className="hover:text-foreground transition-colors">Contact Us</Link>
             <Link href="/terms" className="hover:text-foreground transition-colors">Terms and Conditions</Link>
             <Link href="/refunds" className="hover:text-foreground transition-colors">Refunds and Cancellations</Link>
           </div>
         </footer>
      </main>
    </div>
  );
}
