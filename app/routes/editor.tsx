
import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { ClientOnly } from 'remix-utils/client-only';
import { AppSidebar } from '~/components/app-sidebar';
import { SidebarInset, SidebarProvider } from '~/components/ui/sidebar';
import { SiteHeader } from '~/components/site-header';
import { Button } from '~/components/ui/button';
import { Play, Terminal as TerminalIcon } from 'lucide-react';
import { WebContainer } from '@webcontainer/api';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '~/components/ui/resizable';
import type { Route } from './+types/editor';
import type { Terminal } from 'xterm';

// Lazy load components
const Editor = lazy(() => import('@monaco-editor/react'));
const XTerm = lazy(() => import('~/components/xterm.client').then(m => ({ default: m.XTerm })));

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Code Editor - CodeCanvas" },
    { name: "description", content: "Online Code Editor" },
  ];
}

export default function EditorPage() {
  const [code, setCode] = useState("// Welcome to CodeCanvas\n// Start coding here...\n\nconsole.log('Hello from WebContainer!');\n");
  const [language, setLanguage] = useState("javascript");
  const [isRunning, setIsRunning] = useState(false);
  const webContainerRef = useRef<WebContainer | null>(null);
  const terminalRef = useRef<Terminal | null>(null);

  // Initialize WebContainer
  useEffect(() => {
    let mounted = true;

    async function initWebContainer() {
      try {
        // Check for required security headers
        if (!window.crossOriginIsolated) {
          throw new Error('Security headers missing. WebContainer requires Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy headers.');
        }

        // Only initialize once
        if (webContainerRef.current) return;
        
        console.log('Booting WebContainer...');
        terminalRef.current?.writeln('\x1b[33mBooting WebContainer environment...\x1b[0m');
        
        const webcontainerInstance = await WebContainer.boot();
        
        if (!mounted) return;
        webContainerRef.current = webcontainerInstance;
        
        // Mount initial files
        await webcontainerInstance.mount({
          'package.json': {
            file: {
              contents: JSON.stringify({
                name: 'code-canvas-project',
                type: 'module',
                dependencies: {}
              }, null, 2)
            }
          }
        });

        console.log('WebContainer booted!');
        terminalRef.current?.writeln('\x1b[32m✔ WebContainer booted! Ready to run code.\x1b[0m');
        terminalRef.current?.writeln('\x1b[2mType some code above and click Run.\x1b[0m');
      } catch (error) {
        console.error('Failed to boot WebContainer:', error);
        terminalRef.current?.writeln(`\x1b[31m✘ Failed to boot WebContainer: ${error}\x1b[0m`);
        if (error instanceof Error && error.message.includes('headers')) {
          terminalRef.current?.writeln('\x1b[33mTip: Try restarting the dev server to apply security headers.\x1b[0m');
        }
      }
    }

    initWebContainer();
    return () => { mounted = false; };
  }, []);

  const runCode = async () => {
    if (!webContainerRef.current || !code) return;
    
    setIsRunning(true);
    const terminal = terminalRef.current;
    
    try {
      terminal?.writeln('\x1b[2mRunning code...\x1b[0m');
      
      // Write current code to index.js
      await webContainerRef.current.mount({
        'index.js': {
          file: {
            contents: code
          }
        }
      });

      // Spawn node process
      const process = await webContainerRef.current.spawn('node', ['index.js']);
      
      process.output.pipeTo(new WritableStream({
        write(data) {
          terminal?.write(data);
        }
      }));

      const exitCode = await process.exit;
      terminal?.writeln(`\x1b[2mProcess exited with code ${exitCode}\x1b[0m`);
    } catch (error) {
      console.error('Error running code:', error);
      terminal?.writeln(`\x1b[31mError: ${error}\x1b[0m`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "16rem",
        "--header-height": "3.5rem",
      } as React.CSSProperties}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader title="Code Editor">
          <Button 
            size="sm" 
            onClick={runCode} 
            disabled={isRunning || !webContainerRef.current}
          >
            <Play className="w-4 h-4 mr-2" />
            {isRunning ? 'Running...' : 'Run'}
          </Button>
        </SiteHeader>
        
        <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden">
          <ResizablePanelGroup direction="vertical">
            <ResizablePanel defaultSize={70}>
              <Suspense fallback={<div className="flex items-center justify-center h-full">Loading Editor...</div>}>
                <ClientOnly fallback={<div className="flex items-center justify-center h-full">Initializing...</div>}>
                  {() => (
                    <Editor
                      height="100%"
                      defaultLanguage="javascript"
                      language={language}
                      value={code}
                      onChange={(value) => setCode(value || "")}
                      theme="vs-dark"
                      options={{
                        minimap: { enabled: true },
                        fontSize: 14,
                        wordWrap: 'on',
                        automaticLayout: true,
                        scrollBeyondLastLine: false,
                      }}
                    />
                  )}
                </ClientOnly>
              </Suspense>
            </ResizablePanel>
            
            <ResizableHandle />
            
            <ResizablePanel defaultSize={30}>
              <div className="h-full flex flex-col bg-[#1e1e1e] border-t">
                <div className="flex items-center px-4 py-2 border-b bg-muted/10 text-xs text-muted-foreground uppercase tracking-wider">
                  <TerminalIcon className="w-3 h-3 mr-2" />
                  Terminal
                </div>
                <div className="flex-1 p-2 overflow-hidden">
                  <Suspense fallback={<div className="p-4 text-muted-foreground">Loading Terminal...</div>}>
                    <ClientOnly>
                      {() => (
                        <XTerm 
                          onInit={(term) => {
                            terminalRef.current = term;
                            term.writeln('\x1b[2mInitializing WebContainer...\x1b[0m');
                          }} 
                        />
                      )}
                    </ClientOnly>
                  </Suspense>
                </div>
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
