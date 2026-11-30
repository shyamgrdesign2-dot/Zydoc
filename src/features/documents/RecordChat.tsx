import type { SavedDocument } from '../../lib/records';
import { ChatPage } from '../../pages/Chat';
export function RecordChat({document}:{document:SavedDocument}){return <ChatPage document={document}/>;}
