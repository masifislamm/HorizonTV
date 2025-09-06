import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { toast } from "sonner";
import { ROLES } from "@/convex/schema";
import { RoleProtected } from "@/lib/role-protected-page";
import { Protected } from "@/lib/protected-page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Footer } from "@/components/layout/Footer";

export default function SuperAdminDashboard() {
  const { isLoading } = useAuth();
  const analytics = useQuery(api.analytics.getSuperAdminAnalytics);
  const assignCreditsMutation = useMutation(api.users.assignCredits);
  const creditAssignments = useQuery(api.credits.getCreditAssignments);
  const withdrawalRequests = useQuery(api.credits.getWithdrawalRequests);
  const updateWithdrawalStatusMutation = useMutation(api.credits.updateWithdrawalStatus);

  const [creditsToAssign, setCreditsToAssign] = useState<Record<Id<"users">, number>>({});

  if (isLoading || analytics === undefined || creditAssignments === undefined || withdrawalRequests === undefined) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin" />
      </div>
    );
  }

  const handleAssignCredits = async (adminId: Id<"users">) => {
    const credits = creditsToAssign[adminId];
    if (!credits || credits <= 0) {
      toast.error("Please enter a positive number of credits.");
      return;
    }
    try {
      await assignCreditsMutation({ adminId, credits });
      toast.success(`Successfully assigned ${credits} credits.`);
      setCreditsToAssign({ ...creditsToAssign, [adminId]: 0 });
    } catch (error) {
      toast.error("Failed to assign credits.");
      console.error(error);
    }
  };

  const handleUpdateWithdrawalStatus = async (requestId: Id<"withdrawalRequests">, status: "completed" | "rejected") => {
    try {
      await updateWithdrawalStatusMutation({ requestId, status });
      toast.success(`Withdrawal request has been ${status}.`);
    } catch (error) {
      toast.error("Failed to update withdrawal status.");
      console.error(error);
    }
  };

  return (
    <Protected>
        <RoleProtected requiredRole={ROLES.SUPERADMIN}>
        <div className="min-h-screen bg-background text-foreground">
            <Header />
            <main className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold mb-6">Super Admin Dashboard</h1>

            <Tabs defaultValue="overview">
              <TabsList className="mb-6">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="performance">Admin Performance</TabsTrigger>
                <TabsTrigger value="assignments">Credit Assignments</TabsTrigger>
                <TabsTrigger value="withdrawals">Withdrawal Requests</TabsTrigger>
              </TabsList>

              <TabsContent value="overview">
                {analytics ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                      <Card>
                      <CardHeader>
                          <CardTitle>Total Site Videos</CardTitle>
                      </CardHeader>
                      <CardContent>
                          <p className="text-3xl font-bold">{analytics.totalSiteVideos}</p>
                      </CardContent>
                      </Card>
                      <Card>
                      <CardHeader>
                          <CardTitle>Total Site Views</CardTitle>
                      </CardHeader>
                      <CardContent>
                          <p className="text-3xl font-bold">{analytics.totalSiteViews}</p>
                      </CardContent>
                      </Card>
                      <Card>
                      <CardHeader>
                          <CardTitle>Total Site Likes</CardTitle>
                      </CardHeader>
                      <CardContent>
                          <p className="text-3xl font-bold">{analytics.totalSiteLikes}</p>
                      </CardContent>
                      </Card>
                  </div>
                ) : (
                  <p>No analytics data available.</p>
                )}
              </TabsContent>

              <TabsContent value="performance">
                <Card>
                    <CardHeader>
                    <CardTitle>Admin Performance</CardTitle>
                    </CardHeader>
                    <CardContent>
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>Admin</TableHead>
                            <TableHead>Videos</TableHead>
                            <TableHead>Views</TableHead>
                            <TableHead>Likes</TableHead>
                            <TableHead>Credits</TableHead>
                            <TableHead>Assign Credits</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {analytics?.adminPerformance.map((admin) => (
                            <TableRow key={admin._id}>
                            <TableCell>{admin.name || admin.email}</TableCell>
                            <TableCell>{admin.totalVideos}</TableCell>
                            <TableCell>{admin.totalViews}</TableCell>
                            <TableCell>{admin.totalLikes}</TableCell>
                            <TableCell>{admin.credits}</TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                <Input
                                    type="number"
                                    min="1"
                                    className="w-24"
                                    value={creditsToAssign[admin._id] || ""}
                                    onChange={(e) =>
                                    setCreditsToAssign({
                                        ...creditsToAssign,
                                        [admin._id]: parseInt(e.target.value) || 0,
                                    })
                                    }
                                />
                                <Button onClick={() => handleAssignCredits(admin._id)}>Assign</Button>
                                </div>
                            </TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                    </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="assignments">
                <Card>
                  <CardHeader>
                    <CardTitle>Credit Assignment History</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Super Admin</TableHead>
                          <TableHead>Assigned To</TableHead>
                          <TableHead>Credits</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {creditAssignments?.map((assignment) => (
                          <TableRow key={assignment._id}>
                            <TableCell>{new Date(assignment._creationTime).toLocaleDateString()}</TableCell>
                            <TableCell>{assignment.superAdminName}</TableCell>
                            <TableCell>{assignment.adminName}</TableCell>
                            <TableCell>{assignment.credits}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="withdrawals">
                <Card>
                  <CardHeader>
                    <CardTitle>Withdrawal Requests</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Admin</TableHead>
                          <TableHead>Credits</TableHead>
                          <TableHead>Payment Info</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {withdrawalRequests?.map((request) => (
                          <TableRow key={request._id}>
                            <TableCell>{new Date(request._creationTime).toLocaleDateString()}</TableCell>
                            <TableCell>{request.adminName}</TableCell>
                            <TableCell>{request.credits}</TableCell>
                            <TableCell><p className="max-w-xs truncate">{request.paymentInfo}</p></TableCell>
                            <TableCell>
                              <Badge variant={
                                request.status === 'completed' ? 'default' :
                                request.status === 'rejected' ? 'destructive' :
                                'outline'
                              }>{request.status}</Badge>
                            </TableCell>
                            <TableCell>
                              {request.status === 'pending' && (
                                <div className="flex gap-2">
                                  <Button size="sm" onClick={() => handleUpdateWithdrawalStatus(request._id, 'completed')}>Approve</Button>
                                  <Button size="sm" variant="destructive" onClick={() => handleUpdateWithdrawalStatus(request._id, 'rejected')}>Reject</Button>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
            </main>
        </div>
        <Footer />
        </RoleProtected>
    </Protected>
  );
}