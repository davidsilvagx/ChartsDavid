import { StrictMode, Component, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { installAuthenticatedFetch } from './lib/authenticatedFetch';
installAuthenticatedFetch();
import { AccountProvider } from './components/AccountProvider';
import { AppUpdateOverlay } from './components/AppUpdateOverlay';
import { startAppUpdater } from './lib/appUpdater';

function AccountWorkspaceApp(){const [revision,setRevision]=useState(0);useEffect(()=>{const applied=()=>setRevision(n=>n+1);window.addEventListener('lastchart-account-applied',applied);return()=>window.removeEventListener('lastchart-account-applied',applied);},[]);return <App key={revision}/>;}
class ErrorBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<main style={{fontFamily:'system-ui',padding:32,maxWidth:600,margin:'auto'}}><h1>Vamos retomar sua história.</h1><p>O aplicativo encontrou um problema. Os dados já salvos continuam no navegador.</p><button onClick={()=>window.location.reload()}>Recarregar</button></main>:this.props.children;}
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AccountProvider>
        <AccountWorkspaceApp />
      </AccountProvider>
      <AppUpdateOverlay />
    </ErrorBoundary>
  </StrictMode>,
);
startAppUpdater();
