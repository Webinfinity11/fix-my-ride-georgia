import { useState } from "react";
import { useShowMore } from "./useShowMore";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Search, UserCheck, UserX, Edit2, Wrench } from "lucide-react";
import UserEditDialog from "./UserEditDialog";
import UserServicesList from "./UserServicesList";

interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: 'customer' | 'mechanic' | 'admin';
  is_verified: boolean;
  created_at: string;
  city?: string;
  phone?: string;
}

const AdminUsers = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [servicesDialogOpen, setServicesDialogOpen] = useState(false);
  const [servicesUser, setServicesUser] = useState<User | null>(null);
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      console.log('Fetching users...');
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching users:', error);
        throw error;
      }
      console.log('Fetched users:', data);
      return data as User[];
    },
  });

  const toggleVerificationMutation = useMutation({
    mutationFn: async ({ userId, verified }: { userId: string; verified: boolean }) => {
      console.log('Toggling verification for user:', userId, 'to:', verified);
      
      // Get current admin user
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        throw new Error('Admin user not authenticated');
      }

      // Get current user data for logging
      const { data: currentUserProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      // Update verification status using direct database operation
      const { error } = await supabase
        .from('profiles')
        .update({ 
          is_verified: verified,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);
      
      if (error) {
        console.error('Verification toggle error:', error);
        throw error;
      }

      // Log admin action
      const { error: logError } = await supabase
        .from('admin_logs')
        .insert({
          admin_id: currentUser.id,
          target_type: 'user_verification',
          target_id: userId,
          action: verified ? 'verify' : 'unverify',
          details: {
            old_status: currentUserProfile?.is_verified,
            new_status: verified
          }
        });

      if (logError) {
        console.warn('Failed to log admin action:', logError);
        // Don't throw error for logging failure
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('მომხმარებლის სტატუსი წარმატებით განახლდა');
    },
    onError: (error) => {
      console.error('Verification error:', error);
      toast.error('შეცდომა მომხმარებლის სტატუსის განახლებისას: ' + error.message);
    },
  });

  const filteredUsers = users?.filter(user => {
    const matchesSearch = 
      user.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    
    return matchesSearch && matchesRole;
  });
  const shown = useShowMore(filteredUsers, `${searchTerm}|${roleFilter}`);

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-red-100 text-red-800';
      case 'mechanic':
        return 'bg-blue-100 text-blue-800';
      case 'customer':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return 'ადმინი';
      case 'mechanic':
        return 'მექანიკოსი';
      case 'customer':
        return 'მომხმარებელი';
      default:
        return role;
    }
  };

  const handleEditUser = (user: User) => {
    console.log('Opening edit dialog for user:', user);
    setSelectedUser(user);
    setEditDialogOpen(true);
  };

  const handleViewServices = (user: User) => {
    console.log('Opening services dialog for user:', user);
    setServicesUser(user);
    setServicesDialogOpen(true);
  };

  const handleEditDialogClose = (open: boolean) => {
    setEditDialogOpen(open);
    if (!open) {
      console.log('Closing edit dialog, clearing selected user');
      setSelectedUser(null);
    }
  };

  const handleServicesDialogClose = (open: boolean) => {
    setServicesDialogOpen(open);
    if (!open) {
      console.log('Closing services dialog, clearing services user');
      setServicesUser(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">მომხმარებლების მართვა</h1>
        <div className="animate-pulse space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 bg-muted rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">
          მომხმარებლების მართვა <span className="font-normal text-muted-foreground">({filteredUsers?.length || 0})</span>
        </h1>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="ძებნა სახელით, გვარით ან ელ.ფოსტით..."
              aria-label="ძებნა სახელით, გვარით ან ელ.ფოსტით"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-full sm:w-48" aria-label="როლი">
              <SelectValue placeholder="როლის არჩევა" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ყველა როლი</SelectItem>
              <SelectItem value="customer">მომხმარებელი</SelectItem>
              <SelectItem value="mechanic">მექანიკოსი</SelectItem>
              <SelectItem value="admin">ადმინი</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* The rows wrap by the width they actually get: the sidebar makes it
            much narrower than the screen breakpoints suggest. */}
        <div className="space-y-2">
          {shown.visible?.map((user) => {
            const name = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim();
            return (
              <div key={user.id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
                <div className="min-w-0 flex-[1_1_16rem]">
                  <h3 className="break-words text-base font-medium leading-snug [overflow-wrap:anywhere]">{name || user.email}</h3>
                  {name && <p className="break-all text-sm text-muted-foreground">{user.email}</p>}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge className={getRoleBadgeColor(user.role)}>{getRoleLabel(user.role)}</Badge>
                    {user.is_verified ? (
                      <Badge className="bg-green-100 text-green-800">ვერიფიცირებული</Badge>
                    ) : (
                      <Badge variant="outline">არავერიფიცირებული</Badge>
                    )}
                    {user.city && <span className="text-xs text-muted-foreground">{user.city}</span>}
                  </div>
                </div>

                <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                  <Button size="sm" variant="outline" className="flex-1 sm:flex-none" onClick={() => handleEditUser(user)}>
                    <Edit2 className="mr-1 h-4 w-4" />
                    რედაქტირება
                  </Button>

                  {user.role === 'mechanic' && (
                    <Button size="sm" variant="outline" className="flex-1 sm:flex-none" onClick={() => handleViewServices(user)}>
                      <Wrench className="mr-1 h-4 w-4" />
                      სერვისები
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant={user.is_verified ? "outline" : "default"}
                    className="flex-1 sm:flex-none"
                    onClick={() => toggleVerificationMutation.mutate({ userId: user.id, verified: !user.is_verified })}
                    disabled={toggleVerificationMutation.isPending}
                  >
                    {user.is_verified ? <UserX className="mr-1 h-4 w-4" /> : <UserCheck className="mr-1 h-4 w-4" />}
                    {user.is_verified ? "გაუქმება" : "ვერიფიკაცია"}
                  </Button>
                </div>
              </div>
            );
          })}

          {shown.more}

          {filteredUsers?.length === 0 && (
            <div className="py-8 text-center text-muted-foreground">
              მომხმარებლები ვერ მოიძებნა
            </div>
          )}
        </div>
      </div>

      <UserEditDialog
        user={selectedUser}
        open={editDialogOpen}
        onOpenChange={handleEditDialogClose}
      />

      {servicesUser && (
        <UserServicesList
          userId={servicesUser.id}
          userName={`${servicesUser.first_name} ${servicesUser.last_name}`}
          open={servicesDialogOpen}
          onOpenChange={handleServicesDialogClose}
        />
      )}
    </>
  );
};

export default AdminUsers;
