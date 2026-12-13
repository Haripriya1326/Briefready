import {Routes,Route,Navigate} from 'react-router-dom'
import Landing from './landing';import {Auth,Reset} from './auth';import {Guard} from './store';import Shell,{Overview,NewProject,Projects,Account,Settings} from './dashboard'
import {MapView,Lens,Scope,Brief,Questions} from './results'
export default function App(){return <Routes>
<Route path="/" element={<Landing/>}/><Route path="/signin" element={<Auth mode="signin"/>}/><Route path="/signup" element={<Auth mode="signup"/>}/>
<Route path="/reset-password" element={<Reset/>}/><Route path="/app" element={<Guard><Shell/></Guard>}><Route index element={<Overview/>}/><Route path="new" element={<NewProject/>}/><Route path="map" element={<MapView/>}/><Route path="lens" element={<Lens/>}/><Route path="scope" element={<Scope/>}/><Route path="brief" element={<Brief/>}/><Route path="questions" element={<Questions/>}/><Route path="projects" element={<Projects/>}/><Route path="account" element={<Account/>}/><Route path="settings" element={<Settings/>}/></Route>
<Route path="*" element={<Navigate to="/"/>}/></Routes>}
