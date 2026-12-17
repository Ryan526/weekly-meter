ObjC.import('Carbon')
ObjC.import('Foundation')
ObjC.bindFunction('getppid',['int',[]])

// Physical ANSI key positions. Keep Control + Option + Command mandatory.
const keys = {A:0,S:1,D:2,F:3,H:4,G:5,Z:6,X:7,C:8,V:9,B:11,Q:12,W:13,E:14,R:15,Y:16,T:17,O:31,U:32,I:34,P:35,L:37,J:38,K:40,N:45,M:46}
function send(text) {
    $.NSFileHandle.fileHandleWithStandardOutput.writeData($(text+'\n').dataUsingEncoding($.NSUTF8StringEncoding))
}
function run(args) {
    const parent = $.getppid()
    const letter = args[0]
    if (!/^[A-Z]$/.test(letter)) return send('Invalid shortcut')
    const key = Ref()
    function register(ref) {
        return $.RegisterEventHotKey(keys[letter], 0x1900, {signature:0x4d54524b,id:1}, $.GetApplicationEventTarget(), 0, ref)
    }
    const result = register(key)
    if (result) return send('Shortcut unavailable ('+result+')')
    try {
        send('ready')
        if (args[1] === '--test') {
            const other = Ref()
            const duplicate = register(other)
            if (!duplicate) $.UnregisterEventHotKey(other[0])
            send('Duplicate registration status '+duplicate)
            return
        }
        const event = Ref()
        // Exercise this process's event queue only, without generating keystrokes.
        if (args[1] === '--probe') {
            const probe = Ref()
            if ($.CreateEvent(null,0x6b657962,6,0,0,probe)) return
            $.PostEventToQueue($.GetCurrentEventQueue(),probe[0],0)
            $.ReleaseEvent(probe[0])
        }
        while ($.getppid() === parent) {
            const status = $.ReceiveNextEvent(0,null,1,true,event)
            if (status === -9875) continue
            if (status) break
            const e = event[0]
            // kEventClassKeyboard, kEventHotKeyReleased. Only one registered shortcut.
            if ($.GetEventClass(e) === 0x6b657962 && $.GetEventKind(e) === 6) send('toggle')
            $.ReleaseEvent(e)
        }
    } finally { $.UnregisterEventHotKey(key[0]) }
}
