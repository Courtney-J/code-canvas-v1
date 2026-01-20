import { redirect, useFetcher } from 'react-router';
import { callTrpc } from '~/utils/trpc.server';
import { AppSidebar } from '~/components/app-sidebar';
import { SiteHeader } from '~/components/site-header';
import { SidebarInset, SidebarProvider } from '~/components/ui/sidebar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Checkbox } from '~/components/ui/checkbox';
import { Trash2, Plus, Check, Circle } from 'lucide-react';
import type { Route } from './+types/dashboard';

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { isSignedIn, user } = await caller.auth.me();

  if (!isSignedIn) {
    return redirect('/login');
  }

  const todos = await caller.todo.getAll();

  return { user, todos };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");
  const caller = await callTrpc(request);

  if (intent === "create") {
    const title = formData.get("title") as string;
    if (!title) return null;
    await caller.todo.create({ title });
  } else if (intent === "delete") {
    const id = formData.get("id") as string;
    await caller.todo.delete({ id });
  } else if (intent === "toggle") {
    const id = formData.get("id") as string;
    await caller.todo.toggleComplete({ id });
  }
  return null;
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  const { user, todos } = loaderData;
  const fetcher = useFetcher();
  const isAdding = fetcher.state === "submitting" && fetcher.formData?.get("intent") === "create";

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "16rem",
        "--header-height": "3.5rem",
      } as React.CSSProperties}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader title="Dashboard" />
        <div className="flex flex-1 flex-col p-6 gap-6 max-w-4xl mx-auto w-full">
          <div className="rounded-lg border bg-card p-6">
            <h2 className="text-lg font-semibold">Welcome back</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {user?.email}
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>My Tasks</CardTitle>
              <CardDescription>Manage your daily todos</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <fetcher.Form method="post" className="flex gap-2">
                <input type="hidden" name="intent" value="create" />
                <Input 
                  name="title" 
                  placeholder="Add a new task..." 
                  className="flex-1"
                  autoComplete="off"
                />
                <Button type="submit" disabled={isAdding}>
                  {isAdding ? <Plus className="animate-spin mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                  Add
                </Button>
              </fetcher.Form>

              <div className="space-y-2 mt-4">
                {todos.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No tasks yet. Add one above!</p>
                ) : (
                  todos.map((todo) => (
                    <div 
                      key={todo.id} 
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <fetcher.Form method="post">
                          <input type="hidden" name="intent" value="toggle" />
                          <input type="hidden" name="id" value={todo.id} />
                          <button 
                            type="submit"
                            className={`flex h-5 w-5 items-center justify-center rounded-sm border transition-colors ${
                              todo.completed 
                                ? "bg-primary border-primary text-primary-foreground" 
                                : "border-primary/50 hover:border-primary"
                            }`}
                          >
                            {todo.completed && <Check className="h-3.5 w-3.5" />}
                          </button>
                        </fetcher.Form>
                        <span className={todo.completed ? "line-through text-muted-foreground" : ""}>
                          {todo.title}
                        </span>
                      </div>
                      
                      <fetcher.Form method="post">
                        <input type="hidden" name="intent" value="delete" />
                        <input type="hidden" name="id" value={todo.id} />
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </fetcher.Form>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
