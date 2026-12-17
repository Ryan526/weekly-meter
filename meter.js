ObjC.import('AppKit')

function statusOf(sample, error, now) {
    if (sample && now >= sample.reset) return 'Reset passed'
    if (error) return sample ? 'Stale · ' + error : error
    if (!sample) return 'Checking…'
    if (now < sample.checked || now - sample.checked >= 180000) return 'Stale'
    return ''
}

function run(args) {
    const app = $.NSApplication.sharedApplication
    app.setActivationPolicy($.NSApplicationActivationPolicyAccessory)
    const screen = $.NSScreen.mainScreen.visibleFrame
    const rect = $.NSMakeRect
    const panel = $.NSPanel.alloc.initWithContentRectStyleMaskBackingDefer(
        rect(screen.origin.x + screen.size.width - 274, screen.origin.y + screen.size.height - 136, 254, 116),
        $.NSWindowStyleMaskNonactivatingPanel, $.NSBackingStoreBuffered, false)
    panel.opaque = false
    panel.backgroundColor = $.NSColor.clearColor
    panel.hasShadow = true
    panel.hidesOnDeactivate = false
    panel.canHide = false
    panel.movableByWindowBackground = true
    panel.level = $.NSFloatingWindowLevel
    panel.collectionBehavior = $.NSWindowCollectionBehaviorCanJoinAllSpaces | $.NSWindowCollectionBehaviorFullScreenAuxiliary
    const root = panel.contentView
    function color(r,g,b) { return $.NSColor.colorWithSRGBRedGreenBlueAlpha(r/255,g/255,b/255,1) }
    const mint = color(108,235,192), amber = color(255,188,111), muted = color(183,196,211)
    function box(parent, frame, fill, radius) {
        const view = $.NSBox.alloc.initWithFrame(frame)
        view.boxType = $.NSBoxCustom
        view.borderWidth = 0
        view.cornerRadius = radius
        view.fillColor = fill
        parent.addSubview(view)
        return view
    }
    box(root,rect(0,0,254,116),color(24,31,42),14)
    function label(x,y,w,h,size,weight,ink,value) {
        const field = $.NSTextField.labelWithString(value)
        field.frame = rect(x,y,w,h)
        field.font = $.NSFont.monospacedDigitSystemFontOfSizeWeight(size,weight)
        field.textColor = ink
        root.addSubview(field)
        return field
    }
    const heading = label(13,89,175,16,11,0.3,muted,'CODEX   /   WEEK')
    const amount = label(12,51,108,38,30,0.4,mint,'—')
    const state = label(114,55,130,27,11,0.2,muted,'Checking…')
    state.alignment = $.NSTextAlignmentRight
    box(root,rect(15,46,224,6),color(57,69,83),3)
    const bar = box(root,rect(15,46,0,6),mint,3)
    const reset = label(13,22,230,17,12,0.1,$.NSColor.whiteColor,'Reset unavailable')
    const stamp = label(13,5,230,16,11,0,muted,'No reading yet')
    let shortcut, reader, item, hint
    const example = args[3] === '--example'
    const testing = args[3] === '--test'
    let task, pipe, sample, error, next = 0, start = 0, attempts = 0
    function refresh() {
        if (task) return
        start = Date.now()
        attempts++
        next = testing ? (attempts === 1 ? start + 1800 : Infinity) : start + 120000
        pipe = $.NSPipe.pipe
        task = $.NSTask.alloc.init
        task.launchPath = args[0]
        task.arguments = $([args[1]])
        task.standardOutput = pipe
        task.launch
    }
    function format(ms, pattern) {
        const fmt = $.NSDateFormatter.alloc.init
        if (example) {
            fmt.locale = $.NSLocale.alloc.initWithLocaleIdentifier('en_US_POSIX')
            fmt.timeZone = $.NSTimeZone.timeZoneForSecondsFromGMT(0)
        }
        fmt.dateFormat = pattern
        return ObjC.unwrap(fmt.stringFromDate($.NSDate.dateWithTimeIntervalSince1970(ms/1000)))
    }
    function tick() {
        const now = example ? Date.UTC(2030, 3, 9, 14, 30) : Date.now()
        if (task && !task.running) {
            const data = pipe.fileHandleForReading.readDataToEndOfFile
            task = null
            try {
                const value = JSON.parse(ObjC.unwrap($.NSString.alloc.initWithDataEncoding(data,$.NSUTF8StringEncoding)))
                error = value.error
                if (!error) sample = value
            } catch (_) { error = 'Read failed' }
        }
        if (task && now - start > 26000) task.terminate
        if (!task && (now >= next || now < start || (sample && now >= sample.reset && start < sample.reset))) refresh()
        const problem = statusOf(sample,error,now)
        const visible = sample && now < sample.reset
        heading.stringValue = sample && sample.shared ? 'CHATGPT + CODEX   /   WEEK' : 'CODEX   /   WEEK'
        const ink = problem || (sample && sample.remaining <= 10) ? amber : mint
        amount.stringValue = visible ? sample.remaining + '%' : '—'
        amount.textColor = ink
        state.stringValue = problem ? (visible ? 'STALE' : error ? 'ERROR' : problem) : task ? 'Refreshing…' : 'remaining'
        state.textColor = problem ? amber : muted
        bar.fillColor = ink
        bar.frame = rect(15,46,visible ? 2.24 * sample.remaining : 0,6)
        reset.stringValue = visible ? 'Resets  ' + format(sample.reset,'EEE, MMM d · h:mm a z') : problem || 'Checking…'
        stamp.stringValue = sample ? (problem && error ? error + ' · ' + format(sample.checked,'HH:mm:ss') : 'Checked  ' + format(sample.checked,'MMM d, h:mm:ss a')) : 'No reading yet'
    }
    // Keep the user's preference separate from AppKit's current window state.
    let wantsPanel = true
    let lastRaise = 0
    function restoreIfNeeded(force) {
        if (!wantsPanel) return
        const screens = $.NSScreen.screens
        if (!screens.count) return
        const f = panel.frame
        let reachable = false
        for (let i = 0; i < screens.count; i++) {
            const r = screens.objectAtIndex(i).visibleFrame
            const width = Math.min(f.origin.x + f.size.width, r.origin.x + r.size.width) - Math.max(f.origin.x, r.origin.x)
            const height = Math.min(f.origin.y + f.size.height, r.origin.y + r.size.height) - Math.max(f.origin.y, r.origin.y)
            if (width >= 100 && height >= 60) reachable = true
        }
        if (!reachable) {
            const r = screens.objectAtIndex(0).visibleFrame
            panel.setFrameOrigin($.NSMakePoint(r.origin.x + r.size.width - f.size.width - 20,
                                              r.origin.y + r.size.height - f.size.height - 20))
        }
        const covered = !(panel.occlusionState & $.NSWindowOcclusionStateVisible)
        if (force || !reachable || !panel.visible || (covered && Date.now() - lastRaise > 5000)) {
            panel.orderFrontRegardless
            lastRaise = Date.now()
        }
    }
    function toggle() {
        wantsPanel = !wantsPanel
        if (wantsPanel) restoreIfNeeded(true)
        else panel.orderOut(null)
    }
    function stop() {
        app.stop(null)
        app.postEventAtStart($.NSEvent.otherEventWithTypeLocationModifierFlagsTimestampWindowNumberContextSubtypeData1Data2(15,$.NSMakePoint(0,0),0,0,0,null,0,0,0),true)
    }
    function receive() {
        const data = reader.availableData
        if (!data.length) {
            if (hint.enabled) hint.title = 'Shortcut stopped'
            return
        }
        const lines = ObjC.unwrap($.NSString.alloc.initWithDataEncoding(data,$.NSUTF8StringEncoding)).trim().split('\n')
        for (const line of lines) {
            if (line === 'toggle') {
                toggle()
                if (testing) {
                    console.log('Shortcut queue hid panel', !panel.visible)
                    toggle()
                }
            }
            else if (line === 'ready') {
                hint.title = 'Shortcut   ⌃⌥⌘' + args[2]
                hint.enabled = true
            } else hint.title = line
        }
        reader.waitForDataInBackgroundAndNotify
    }
    const files = $.NSFileManager.defaultManager
    function cycle() {
        if (files.fileExistsAtPath('.toggle')) {
            if (files.removeItemAtPathError('.toggle',null)) toggle()
        }
        restoreIfNeeded(false)
        tick()
        if (testing && attempts >= 2 && !task) {
            console.log(JSON.stringify([attempts,ObjC.unwrap(heading.stringValue),ObjC.unwrap(amount.stringValue),ObjC.unwrap(reset.stringValue),ObjC.unwrap(stamp.stringValue),ObjC.unwrap(hint.title),error]))
            toggle()
            console.log('Hidden', !panel.visible)
            toggle()
            console.log('Restored', panel.visible)
            stop()
        }
    }
    function action(fn) { return {types:['void',['id']],implementation:fn} }
    ObjC.registerSubclass({name:'MeterDrag',superclass:'NSView',methods:{
        'mouseDown:':action(function(event){panel.performWindowDragWithEvent(event)})
    }})
    root.addSubview($.MeterDrag.alloc.initWithFrame(rect(0,0,189,116)))
    ObjC.registerSubclass({name:'MeterActions',methods:{
        'reveal:':action(function(){wantsPanel = true; restoreIfNeeded(true)}),
        'update:':action(refresh),'dismiss:':action(stop),'flip:':action(toggle),
        'cycle:':action(cycle),'receive:':action(receive)
    }})
    const actions = $.MeterActions.alloc.init
    function button(x,title,selector,tip) {
        const b = $.NSButton.buttonWithTitleTargetAction(title,actions,selector)
        b.bordered = false
        b.frame = rect(x,83,25,28)
        b.font = $.NSFont.systemFontOfSize(18)
        b.appearance = $.NSAppearance.appearanceNamed($.NSAppearanceNameDarkAqua)
        b.toolTip = tip
        root.addSubview(b)
    }
    button(191,'↻','update:','Refresh now')
    button(218,'×','flip:','Hide · restore from Week in menu bar')
    // Render only our own view. Never start the account reader or the hotkey helper.
    if (example) {
        sample = {checked: Date.UTC(2030, 3, 9, 14, 30), reset: Date.UTC(2030, 3, 12, 9), remaining: 64, shared: true}
        next = Infinity
        tick()
        root.layoutSubtreeIfNeeded
        const bitmap = root.bitmapImageRepForCachingDisplayInRect(root.bounds)
        root.cacheDisplayInRectToBitmapImageRep(root.bounds,bitmap)
        const png = bitmap.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$.NSDictionary.dictionary)
        if (!png.writeToFileAtomically('docs/example.png', true)) throw Error('Cannot write docs/example.png')
        return
    }
    item = $.NSStatusBar.systemStatusBar.statusItemWithLength(-1)
    item.button.title = 'Week'
    const menu = $.NSMenu.alloc.initWithTitle('Weekly allowance')
    menu.autoenablesItems = false
    function option(title, selector) {
        const entry = menu.addItemWithTitleActionKeyEquivalent(title,selector,'')
        entry.target = actions
        return entry
    }
    option('Show meter','reveal:')
    option('Show / Hide meter','flip:')
    hint = option('Checking shortcut…','flip:')
    hint.enabled = false
    option('Refresh now','update:')
    option('Quit meter','dismiss:')
    item.menu = menu
    const channel = $.NSPipe.pipe
    reader = channel.fileHandleForReading
    $.NSNotificationCenter.defaultCenter.addObserverSelectorNameObject(actions,'receive:',$.NSFileHandleDataAvailableNotification,reader)
    reader.waitForDataInBackgroundAndNotify
    shortcut = $.NSTask.alloc.init
    shortcut.launchPath = '/usr/bin/osascript'
    shortcut.arguments = $(['-l','JavaScript','hotkey.js',args[2],testing ? '--probe' : '--run'])
    shortcut.standardOutput = channel
    shortcut.launch
    panel.orderFrontRegardless
    tick()
    const timer = $.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(0.5,actions,'cycle:',null,true)
    app.run
    timer.invalidate
    if (shortcut.running) shortcut.terminate
    if (task && task.running) task.terminate
    panel.orderOut(null)
}
