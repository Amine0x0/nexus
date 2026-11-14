import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { chatApi } from '../api/chatApi';
import { allowedFile, revokePreviews, isImage, MAX_FILES, MAX_SIZE } from '../utils/chatUtils';
export { useCopy, useAttachments, useClickOutside, useFileUrl };



const useCopy = () => {
    const [copied, setCopied] = useState(false);
    const copy = async text => {
        try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }
        catch { /* clipboard blocked */ }
    };
    return [copied, copy];
}

const useAttachments = () => {
    const [files, setFiles] = useState([]);
    const [notice, setNotice] = useState('');
    const filesRef = useRef(files);
    filesRef.current = files;
    useEffect(() => () => revokePreviews(filesRef.current), []);
    const add = list => {
        const incoming = [...list];
        const accepted = incoming.filter(file => allowedFile(file) && file.size <= MAX_SIZE);
        const refused = incoming.filter(file => !accepted.includes(file));
        setNotice([
            refused.length && `Not added (type not allowed or over 10 MB): ${refused.map(file => file.name).join(', ')}`,
            files.length + accepted.length > MAX_FILES && `Up to ${MAX_FILES} files per message`,
        ].filter(Boolean).join(' · '));
        const items = accepted.slice(0, MAX_FILES - files.length).map(file => ({
            id: `${file.name}-${file.size}-${Math.random()}`, file, url: isImage(file) ? URL.createObjectURL(file) : null,
        }));
        setFiles(current => [...current, ...items]);
    };
    const clear = (items = files) => { setNotice(''); revokePreviews(items); setFiles(current => current.filter(item => !items.includes(item))); };
    const remove = id => clear(files.filter(item => item.id === id));
    return { files, notice, add, remove, clear };
}

const useClickOutside = (ref, onOutside, active) => {
    const onOutsideRef = useRef(onOutside);
    onOutsideRef.current = onOutside;
    useEffect(() => {
        if (!active) return undefined;
        const handle = event => { if (!ref.current?.contains(event.target)) onOutsideRef.current(); };
        document.addEventListener('pointerdown', handle);
        return () => document.removeEventListener('pointerdown', handle);
    }, [active]);
}

const useFileUrl = url => {                 // rename param: callers pass a URL string (stage.jsx:84)  
    const [blobUrl, setBlobUrl] = useState(null);  
    useEffect(() => {  
        let active = true;  
        let objectUrl = null;  
        chatApi.getFile(url)  
            .then(blob => { if (active) { objectUrl = URL.createObjectURL(blob); setBlobUrl(objectUrl); } })  
            .catch(() => { /* a file that fails to load just shows no preview */ });  
        return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };  
    }, [url]);  
    return blobUrl;  
}  