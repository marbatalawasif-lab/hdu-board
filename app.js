/* HDU Board — charge nurse shift board.
 * Privacy: bed numbers only, all data in this device's IndexedDB, no network requests.
 */
(function () {
  'use strict';

  // ---------- Constants ----------
  var BED_GROUPS = [
    ['R1', 'R2', 'R5', 'R6'],
    ['3-1', '3-2', '3-3', '3-4', '3-5'],
    ['9-1', '9-2', '9-3', '9-4'],
    ['8-1', '8-2', '8-3', '8-4'],
    ['7-1', '7-2', '7-3', '7-4'],
    ['4-1', '4-2', '4-3', '4-4']
  ];
  var BEDS = [].concat.apply([], BED_GROUPS);
  var STD_INF = ['Noradrenaline', 'Adrenaline', 'Dobutamine', 'Vasopressin', 'Heparin', 'Insulin', 'Amiodarone',
    'Furosemide', 'GTN', 'Midazolam', 'Fentanyl', 'Morphine', 'Potassium', 'Magnesium', 'TPN', 'Blood products'];
  var VASO = ['Noradrenaline', 'Adrenaline', 'Vasopressin'];
  var STATUSES = ['red', 'yellow', 'green', 'empty'];
  var ISO = ['contact', 'droplet', 'airborne'];
  var O2 = ['nc', 'fm', 'venturi', 'nrb', 'hfnc', 'niv', 'trach', 'other'];
  var LINES = ['central', 'cannula', 'foley', 'ngt', 'drains'];
  var PI_STAGES = ['1', '2', '3', '4', 'U', 'DTI'];
  var TASK_CATS = ['med', 'lab', 'img', 'consult', 'other'];
  var ROUND_ITEMS = ['seen', 'vitals', 'pumps', 'lines', 'skin', 'safety', 'fluids', 'pain'];
  var FLAGS = ['dnr', 'vaso', 'inf', 'iso', 'o2', 'fall', 'restraints', 'npo', 'out', 'pend'];
  var PEND = ['X-ray', 'CT', 'MRI', 'Echo', 'US', 'Doppler', 'ECG'];
  var OUT = ['xray', 'ct', 'mri', 'echo', 'us', 'or', 'cath', 'endo', 'ir', 'dialysis', 'other'];
  var HIDDEN_LOCK_MS = 30000;
  var PBKDF2_ITER = 150000;

  // ---------- Strings ----------
  var STR = {
    en: {
      appName: 'HDU Board', home: 'Beds', rounds: 'Round', handover: 'Handover', settings: 'Settings', lock: 'Lock',
      occupied: 'Occupied', red: 'Heavy', yellow: 'Stable', green: 'Shift out', empty: 'Empty', dnr: 'DNR', vasoBeds: 'Vasopressor',
      clearFilter: 'Clear filter', filterBy: 'Filter', status: 'Status', nurse: 'Nurse in charge', diagnosis: 'Diagnosis (brief)',
      yes: 'Yes', no: 'No', isolation: 'Isolation', none: 'None', contact: 'Contact', droplet: 'Droplet', airborne: 'Airborne',
      oxygen: 'Oxygen', o2_nc: 'Nasal cannula', o2_fm: 'Face mask', o2_venturi: 'Venturi', o2_nrb: 'Non-rebreather',
      o2_hfnc: 'HFNC', o2_niv: 'CPAP / BiPAP', o2_trach: 'Trach mask', o2_other: 'Other', o2Detail: 'Flow / FiO₂',
      lines: 'Lines & tubes', central: 'Central line', cannula: 'Cannula', foley: 'Foley', ngt: 'NGT', drains: 'Drains',
      lineDetail: 'Site / date / details', safety: 'Safety', fall: 'Fall risk', restraints: 'Restraints', npo: 'NPO',
      pi: 'Pressure injury', piStage: 'Stage', piSite: 'Site', stage_U: 'Unstageable', stage_DTI: 'DTI', stage: 'Stage',
      infusions: 'Infusions', other: 'Other…', addOther: 'Add', otherPh: 'Infusion name', rate: 'Rate', conc: 'Concentration',
      ratePh: '5 ml/hr', concPh: '4 mg / 50 ml', remove: 'Remove', optional: 'optional',
      tasks: 'Pending tasks', task_med: 'Medication', task_lab: 'Lab', task_img: 'Imaging', task_consult: 'Consult', task_other: 'Other',
      taskPh: 'What needs doing', addTask: 'Add', noTasks: 'No tasks', overdue: 'Overdue', done: 'done',
      handoverNotes: 'Handover notes', handoverPh: 'Key points for the next shift…',
      clearBed: 'New patient / clear bed', clearBedQ: 'Clear ALL data for bed {bed}?',
      clearBedMsg: 'This erases status, DNR, isolation, infusions, tasks and notes so nothing carries over to the next patient. This cannot be undone.',
      clearConfirm: 'Yes, clear bed', cancel: 'Cancel', ok: 'OK',
      newShift: 'Start new shift', newShiftQ: 'Start a new shift?',
      newShiftMsg: 'Completed tasks and round ticks will be cleared. Patient data stays.', newShiftOk: 'Start new shift',
      back: 'Back', bed: 'Bed', roundDone: '{n} of {t} beds done', remaining: 'Remaining', allDone: 'All beds checked ✓',
      next: 'Next bed', prev: 'Previous', skipEmpty: 'Occupied beds only', openBed: 'Open bed page', noBeds: 'No occupied beds',
      r_seen: 'Patient seen', r_vitals: 'Vitals reviewed', r_pumps: 'Infusions & pumps checked', r_lines: 'Lines & drains checked',
      r_skin: 'Pressure areas / repositioned', r_safety: 'Safety (rails, call bell, alarms)', r_fluids: 'Fluid balance', r_pain: 'Pain assessed',
      itemsLeft: '{n} left', handoverTitle: 'Handover summary', print: 'Print', emptyBeds: 'Empty beds', generated: 'Generated',
      pinSet: 'Choose a 4-digit PIN', pinConfirm: 'Enter the PIN again', pinEnter: 'Enter PIN', pinWrong: 'Wrong PIN',
      pinMismatch: 'PINs did not match — try again', pinWait: 'Too many attempts. Wait {s}s', forgot: 'Forgot PIN?',
      forgotMsg: 'The only way to reset the PIN is to erase ALL data on this iPad. Continue?', eraseAll: 'Erase all data',
      privacyNote: 'Bed numbers only — never enter patient names or file numbers. Data stays on this iPad.',
      lang: 'Language', changePin: 'Change PIN', autoLock: 'Auto-lock after inactivity (minutes)', customInf: 'Added infusions',
      noCustom: 'None yet', eraseAllMsg: 'Erase every bed, setting and the PIN from this iPad? This cannot be undone.',
      about: 'All data is stored only on this device (IndexedDB). Nothing is sent over the internet.', storage: 'Storage',
      persistOk: 'Protected from automatic clearing', persistNo: 'Not protected yet — open the app from the Home Screen icon',
      pending: '{n} pending', shiftDone: 'New shift started', cleared: 'Bed cleared', privacy: 'Privacy',
      dnrYes: 'DNR: YES', flags: 'Flags', notes: 'Notes', diag: 'Dx', isoShort: 'Isolation', nothingSet: 'No details entered',
      assign: 'Nurse assignment', staff: 'Nurses', staffAdd: 'Add', staffPh: 'Nurse name',
      staffEmpty: 'Add your nurses once — the list stays saved on this iPad.', assignHint: 'Pick a nurse, then tap their beds. Tap again to remove.',
      pickFirst: 'Pick a nurse first', unassign: 'No nurse', editList: 'Edit list', done: 'Done', bedsN: '{n} beds',
      clearAssign: 'Clear all assignments', clearAssignQ: 'Remove the nurse from every bed?', clearBtn: 'Clear', keep: 'Keep',
      keepAssignQ: 'Clear nurse assignments too?', keepAssignMsg: 'Choose Keep if the same nurses continue.', assignCleared: 'Assignments cleared',
      offUnit: 'Off unit', offUnitNow: 'Patient off unit now', returned: 'Back on unit', since: 'since', outWhere: 'Where?',
      out_xray: 'X-ray', out_ct: 'CT', out_mri: 'MRI', out_echo: 'Echo', out_us: 'Ultrasound', out_or: 'OR', out_cath: 'Cath lab',
      out_endo: 'Endoscopy', out_ir: 'IR', out_dialysis: 'Dialysis', out_other: 'Other', updateReady: 'Update ready — tap',
      pendInv: 'Pending tests', pendHint: 'Tap = pending. Tap again when it\'s done.', pendDone: 'done',
      importTitle: 'Import beds', importHint: 'Open a prepared bed-data file, or paste its text. Patient names are never imported.',
      importFile: 'Choose file', importPaste: 'Import pasted text', importPh: '…or paste the data here',
      importQ: 'Import {n} beds?', importMsg: 'Current data on these beds will be replaced. Review every bed after importing.',
      importOk: 'Import', importDone: '{n} beds imported — review each one', importBad: 'This file is not valid bed data',
      autoTitle: 'Auto assignment', onDutyHint: 'Tap the nurses on this shift:', suggest: 'Suggest assignment', applyAssign: 'Apply assignment',
      loadRule: 'Load: Heavy 3 · Stable 2 · Shift out 1 · +1 on vasopressor. Pregnant staff get no isolation patients. Nearby beds are kept together where possible.',
      pregnant: 'Pregnant', noDuty: 'Choose at least one nurse on duty', unassignedWarn: 'Not assigned (no eligible nurse): {beds}',
      loadLbl: 'load', applied: 'Assignment applied', applyQ: 'Apply this assignment?', applyMsg: 'It replaces the nurse on every occupied bed. You can still change any bed by hand.',
      bedside: 'Bedside', myBeds: 'My beds today', myBedsHint: 'Tap the beds you are caring for.', day: 'Day', night: 'Night',
      bsNewShift: 'New shift', sbar: 'SBAR handover', dueNow: 'Due now and in the next hour', overdueN: '{n} overdue', nothingDue: 'Nothing due in the next hour ✓',
      noMine: 'Choose your beds above.', bsTasks: 'Tasks', nLeft: '{n} left', taskText: 'Task', add: 'Add', badTime: 'Time? e.g. 10:00 or 1000',
      io: 'Intake / Output', ioIn: 'In', ioOut: 'Out', balance: 'Balance', ioWhat: 'what (IVF, urine, drain)', addIn: '+ In', addOut: '+ Out', ioEntries: 'Entries ({n})',
      bsLines: 'Lines and drains', lineName: 'Line / drain', lineDate: 'dd/mm', daysN: 'day {n}',
      escLbl: 'Call the doctor if…', noteLbl: 'Notes for handover', personalAid: 'Personal aid only — not the official patient record.',
      bsNewQ: 'Start a new bedside shift?', bsNewMsg: 'Clears tasks, intake/output, care given, results and done items for your beds. Pending labs, planned procedures and open orders carry over. Medications (with new dose times), lines and call-the-doctor limits stay.',
      bsNewDone: 'New bedside shift started', undo: 'Undo', undone: 'Undone', copy: 'Copy', copied: 'Copied', close: 'Close',
      sbarTitle: 'Bedside handover', notDone: 'Not done', callIf: 'Call doctor if',
      meds: 'Medications', medName: 'Medication', medDose: 'Dose / route', medFirst: 'First dose', freqOnce: 'Once',
      medHint: 'Doses for this shift are added to the tasks and reminders automatically.', medFrom: 'from', nextDose: 'next',
      remindTitle: 'Due now', show: 'Show', remindNote: 'Reminders sound only while the app is open on screen.', medDil: 'Dilution (e.g. 100 ml NS)', medOver: 'Over (e.g. 30 min)', medNote: 'Titration / hold / if dose increases…', medAdd: 'Add medication', labsT: 'Labs', procsT: 'Procedures & imaging', ordersT: 'Doctor orders', careT: 'Care I gave', tapCycle: 'Tap: to send → sent → result back → remove', tapCycleP: 'Tap: planned → done → remove', labNote: 'Results to report (e.g. K 3.1, Hb 7.2)', other: 'Other…', stTodo: 'to send', stSent: 'sent', stBack: 'back', stPlan: 'planned', stDone: 'done', orderText: 'New order', careHint: 'Tap to log it with the time now', labsPending: 'Labs pending', labsBack: 'Labs back', procsPlan: 'Procedures planned', procsDone: 'Procedures done', ordersOpen: 'Orders not done', careGiven: 'Care given', pickCat: 'Pick the class, then the medication (or type its name):', typeName: 'Type the name in the box below', remindLocked: 'A dose or task is due — unlock to see it'
    },
    ar: {
      appName: 'لوحة HDU', home: 'الأسرة', rounds: 'الراوند', handover: 'التسليم', settings: 'الإعدادات', lock: 'قفل',
      occupied: 'مشغول', red: 'ثقيلة', yellow: 'مستقر', green: 'خروج', empty: 'فاضي', dnr: 'DNR', vasoBeds: 'Vasopressor',
      clearFilter: 'إلغاء الفلتر', filterBy: 'فلتر', status: 'الحالة', nurse: 'الممرض المسؤول', diagnosis: 'التشخيص باختصار',
      yes: 'نعم', no: 'لا', isolation: 'العزل', none: 'لا يوجد', contact: 'Contact', droplet: 'Droplet', airborne: 'Airborne',
      oxygen: 'الأكسجين', o2_nc: 'Nasal cannula', o2_fm: 'Face mask', o2_venturi: 'Venturi', o2_nrb: 'Non-rebreather',
      o2_hfnc: 'HFNC', o2_niv: 'CPAP / BiPAP', o2_trach: 'Trach mask', o2_other: 'أخرى', o2Detail: 'التدفق / FiO₂',
      lines: 'الخطوط والأنابيب', central: 'Central line', cannula: 'Cannula', foley: 'Foley', ngt: 'NGT', drains: 'Drains',
      lineDetail: 'المكان / التاريخ / تفاصيل', safety: 'السلامة', fall: 'خطر سقوط', restraints: 'Restraints', npo: 'NPO',
      pi: 'قرحة الفراش', piStage: 'الدرجة', piSite: 'المكان', stage_U: 'Unstageable', stage_DTI: 'DTI', stage: 'درجة',
      infusions: 'الإنفيوجن', other: 'أخرى…', addOther: 'إضافة', otherPh: 'اسم الإنفيوجن', rate: 'Rate', conc: 'التركيز',
      ratePh: '5 ml/hr', concPh: '4 mg / 50 ml', remove: 'حذف', optional: 'اختياري',
      tasks: 'المهام المعلقة', task_med: 'دواء', task_lab: 'تحليل', task_img: 'أشعة', task_consult: 'استشارة', task_other: 'أخرى',
      taskPh: 'وش المطلوب', addTask: 'إضافة', noTasks: 'لا توجد مهام', overdue: 'متأخرة', done: 'منجزة',
      handoverNotes: 'ملاحظات التسليم', handoverPh: 'أهم النقاط للشفت الجاي…',
      clearBed: 'مريض جديد / تفريغ السرير', clearBedQ: 'مسح كل بيانات السرير {bed}؟',
      clearBedMsg: 'راح ينمسح: الحالة، DNR، العزل، الإنفيوجن، المهام والملاحظات — عشان ما ينتقل شي للمريض الجديد. ما تقدر تتراجع.',
      clearConfirm: 'نعم، فرّغ السرير', cancel: 'إلغاء', ok: 'تمام',
      newShift: 'بداية شفت جديد', newShiftQ: 'تبدأ شفت جديد؟',
      newShiftMsg: 'راح تنمسح المهام المنجزة وعلامات الراوند. بيانات المرضى تبقى.', newShiftOk: 'ابدأ شفت جديد',
      back: 'رجوع', bed: 'سرير', roundDone: '{n} من {t} أسرة خلصت', remaining: 'الباقي', allDone: 'كل الأسرة تمت ✓',
      next: 'السرير التالي', prev: 'السابق', skipEmpty: 'الأسرة المشغولة فقط', openBed: 'فتح صفحة السرير', noBeds: 'لا توجد أسرة مشغولة',
      r_seen: 'شفت المريض', r_vitals: 'راجعت العلامات الحيوية', r_pumps: 'راجعت الإنفيوجن والمضخات', r_lines: 'راجعت الخطوط والدرينات',
      r_skin: 'مناطق الضغط / تغيير الوضعية', r_safety: 'السلامة (الحواجز، الجرس، الإنذارات)', r_fluids: 'توازن السوائل', r_pain: 'تقييم الألم',
      itemsLeft: 'باقي {n}', handoverTitle: 'ملخص التسليم', print: 'طباعة', emptyBeds: 'الأسرة الفاضية', generated: 'وقت الإنشاء',
      pinSet: 'اختر رمز PIN من 4 أرقام', pinConfirm: 'أعد إدخال الرمز', pinEnter: 'أدخل رمز PIN', pinWrong: 'رمز خطأ',
      pinMismatch: 'الرمزين مو متطابقين — حاول مرة ثانية', pinWait: 'محاولات كثيرة. انتظر {s} ثانية', forgot: 'نسيت الرمز؟',
      forgotMsg: 'الطريقة الوحيدة لتغيير الرمز هي مسح كل البيانات من هذا الآيباد. تكمل؟', eraseAll: 'مسح كل البيانات',
      privacyNote: 'رقم السرير فقط — لا تكتب اسم المريض ولا رقم الملف أبداً. البيانات تبقى داخل هذا الآيباد.',
      lang: 'اللغة', changePin: 'تغيير رمز PIN', autoLock: 'قفل تلقائي بعد عدم الاستخدام (دقائق)', customInf: 'إنفيوجن مضافة',
      noCustom: 'لا يوجد', eraseAllMsg: 'مسح كل الأسرة والإعدادات والرمز من هذا الآيباد؟ ما تقدر تتراجع.',
      about: 'كل البيانات محفوظة داخل هذا الجهاز فقط (IndexedDB). ولا شي ينرسل للإنترنت.', storage: 'التخزين',
      persistOk: 'محمي من المسح التلقائي', persistNo: 'غير محمي للحين — افتح التطبيق من أيقونة الشاشة الرئيسية',
      pending: '{n} معلقة', shiftDone: 'بدأ شفت جديد', cleared: 'تم تفريغ السرير', privacy: 'الخصوصية',
      dnrYes: 'DNR: نعم', flags: 'التنبيهات', notes: 'ملاحظات', diag: 'التشخيص', isoShort: 'عزل', nothingSet: 'ما فيه تفاصيل',
      assign: 'توزيع الممرضين', staff: 'الممرضين', staffAdd: 'إضافة', staffPh: 'اسم الممرض',
      staffEmpty: 'أضف أسماء الممرضين مرة وحدة — القائمة تبقى محفوظة في هذا الآيباد.', assignHint: 'اختر الممرض، بعدين اضغط على أسرّته. اضغط مرة ثانية للإلغاء.',
      pickFirst: 'اختر ممرض أول', unassign: 'بدون ممرض', editList: 'تعديل القائمة', done: 'تم', bedsN: '{n} أسرّة',
      clearAssign: 'مسح كل التوزيع', clearAssignQ: 'تمسح الممرض من كل الأسرّة؟', clearBtn: 'امسح', keep: 'خلّه',
      keepAssignQ: 'تمسح توزيع الممرضين بعد؟', keepAssignMsg: 'اختر «خلّه» إذا نفس الممرضين مكملين.', assignCleared: 'انمسح التوزيع',
      offUnit: 'خارج القسم', offUnitNow: 'المريض طالع من القسم الحين', returned: 'رجع للقسم', since: 'من', outWhere: 'وين؟',
      out_xray: 'أشعة X', out_ct: 'CT', out_mri: 'رنين MRI', out_echo: 'إيكو', out_us: 'سونار', out_or: 'العمليات', out_cath: 'القسطرة',
      out_endo: 'المناظير', out_ir: 'أشعة تداخلية', out_dialysis: 'الغسيل', out_other: 'أخرى', updateReady: 'تحديث جاهز — اضغط',
      pendInv: 'فحوصات معلقة', pendHint: 'اضغط = معلّق. اضغط مرة ثانية لما يخلص.', pendDone: 'خلص',
      importTitle: 'استيراد الأسرّة', importHint: 'افتح ملف بيانات الأسرّة الجاهز أو الصق النص. أسماء المرضى ما تنستورد أبداً.',
      importFile: 'اختيار ملف', importPaste: 'استيراد النص الملصوق', importPh: '…أو الصق البيانات هنا',
      importQ: 'تستورد {n} سرير؟', importMsg: 'بيانات هذي الأسرّة الحالية بتنستبدل. راجع كل سرير بعد الاستيراد.',
      importOk: 'استيراد', importDone: 'تم استيراد {n} سرير — راجع كل واحد', importBad: 'الملف هذا مو بيانات أسرّة صحيحة',
      autoTitle: 'توزيع تلقائي', onDutyHint: 'اختر الممرضين اللي في هذا الشفت:', suggest: 'اقترح التوزيع', applyAssign: 'اعتمد التوزيع',
      loadRule: 'الحمل: ثقيلة ٣ · مستقر ٢ · خروج ١ · +١ للـ Vasopressor. الممرضة الحامل ما ينعطى لها مريض عزل. الأسرّة القريبة تنعطى لنفس الممرض قدر الإمكان.',
      pregnant: 'حامل', noDuty: 'اختر ممرض واحد على الأقل', unassignedWarn: 'ما انوزعت (ما فيه ممرض مناسب): {beds}',
      loadLbl: 'الحمل', applied: 'تم اعتماد التوزيع', applyQ: 'تعتمد هذا التوزيع؟', applyMsg: 'يستبدل الممرض في كل الأسرّة المشغولة. وتقدر تعدّل أي سرير يدوياً بعدها.',
      bedside: 'بجانب السرير', myBeds: 'أسرّتي اليوم', myBedsHint: 'اضغط على الأسرّة اللي عندك.', day: 'صباحي', night: 'ليلي',
      bsNewShift: 'شفت جديد', sbar: 'تسليم SBAR', dueNow: 'المستحق الحين وخلال ساعة', overdueN: '{n} متأخرة', nothingDue: 'ما فيه شي مستحق خلال ساعة ✓',
      noMine: 'اختر أسرّتك من فوق.', bsTasks: 'المهام', nLeft: 'باقي {n}', taskText: 'المهمة', add: 'إضافة', badTime: 'الوقت؟ مثلاً 10:00 أو 1000',
      io: 'الداخل / الخارج', ioIn: 'داخل', ioOut: 'خارج', balance: 'الفرق', ioWhat: 'وش هو (IVF، بول، درين)', addIn: '+ داخل', addOut: '+ خارج', ioEntries: 'القيود ({n})',
      bsLines: 'الخطوط والدرينات', lineName: 'الخط / الدرين', lineDate: 'يوم/شهر', daysN: 'يوم {n}',
      escLbl: 'اتصل بالطبيب إذا…', noteLbl: 'ملاحظات للتسليم', personalAid: 'مساعدة شخصية فقط — مو السجل الرسمي للمريض.',
      bsNewQ: 'تبدأ شفت جديد بجانب السرير؟', bsNewMsg: 'يمسح المهام والداخل/الخارج والعناية والنتائج واللي خلص لأسرّتك. التحاليل المعلقة والإجراءات المخططة والأوامر اللي ما خلصت تبقى. الأدوية (بأوقات جرعات جديدة) والخطوط وحدود الاتصال بالطبيب تبقى.',
      bsNewDone: 'بدأ شفت جديد بجانب السرير', undo: 'تراجع', undone: 'تم التراجع', copy: 'نسخ', copied: 'تم النسخ', close: 'إغلاق',
      sbarTitle: 'تسليم بجانب السرير', notDone: 'ما خلص', callIf: 'اتصل بالطبيب إذا',
      meds: 'الأدوية', medName: 'الدواء', medDose: 'الجرعة / الطريقة', medFirst: 'أول جرعة', freqOnce: 'مرة وحدة',
      medHint: 'جرعات هذا الشفت تنضاف للمهام والتذكير تلقائياً.', medFrom: 'من', nextDose: 'الجاية',
      remindTitle: 'حان الوقت', show: 'عرض', remindNote: 'التذكير يرن بس والتطبيق مفتوح على الشاشة.', medDil: 'التخفيف (مثلاً 100 ml NS)', medOver: 'المدة (مثلاً 30 دقيقة)', medNote: 'التعديل / متى يوقف / إذا زادت الجرعة…', medAdd: 'إضافة دواء', labsT: 'التحاليل', procsT: 'الإجراءات والأشعة', ordersT: 'أوامر الطبيب', careT: 'العناية اللي قدمتها', tapCycle: 'اضغط: ينسحب ← انسحب ← طلعت النتيجة ← إزالة', tapCycleP: 'اضغط: مخطط ← تم ← إزالة', labNote: 'نتائج لازم تتبلغ (مثلاً K 3.1، Hb 7.2)', other: 'أخرى…', stTodo: 'ينسحب', stSent: 'انسحب', stBack: 'طلعت', stPlan: 'مخطط', stDone: 'تم', orderText: 'أمر جديد', careHint: 'اضغط عشان تسجلها بالوقت الحين', labsPending: 'تحاليل معلقة', labsBack: 'تحاليل طلعت', procsPlan: 'إجراءات مخططة', procsDone: 'إجراءات تمت', ordersOpen: 'أوامر ما خلصت', careGiven: 'العناية المقدمة', pickCat: 'اختر التصنيف ثم الدواء (أو اكتب اسمه):', typeName: 'اكتب الاسم في الخانة تحت', remindLocked: 'فيه جرعة أو مهمة حان وقتها — افتح القفل'
    }
  };

  // ---------- State ----------
  var S = {
    settings: { lang: 'ar', pinHash: null, salt: null, customInfusions: [], staff: [], autoLockMin: 5, failCount: 0, waitUntil: 0 },
    beds: {},
    route: { view: 'home' },
    filter: { kind: null, v: null },
    locked: true,
    lockMode: 'enter', pinBuf: '', pinFirst: '', pinMsg: '',
    roundBed: null, skipEmpty: true,
    lastRenderKey: '', lastActivity: Date.now(), hiddenAt: 0, persisted: null, updateReady: false, swReg: null, bs: null
  };

  // ---------- Helpers ----------
  function $(s, el) { return (el || document).querySelector(s); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function t(k, vars) {
    var s = (STR[S.settings.lang] || STR.en)[k];
    if (s === undefined) s = STR.en[k] !== undefined ? STR.en[k] : k;
    if (vars) Object.keys(vars).forEach(function (v) { s = s.replace('{' + v + '}', vars[v]); });
    return s;
  }
  function bid(id) { return '<bdi dir="ltr" class="bid">' + esc(id) + '</bdi>'; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function emptyBed(id) {
    var lines = {};
    LINES.forEach(function (l) { lines[l] = { on: false, detail: '' }; });
    return {
      id: id, status: 'empty', nurse: '', diagnosis: '', dnr: false, iso: [], o2: { type: '', detail: '' },
      lines: lines, fall: false, restraints: false, npo: false, pi: { stage: '', site: '' }, out: { to: '', since: '', detail: '' },
      infusions: [], tasks: [], round: {}, handover: '', updatedAt: 0
    };
  }
  function normalizeBed(id, stored) {
    var b = emptyBed(id);
    if (!stored) return b;
    Object.keys(b).forEach(function (k) { if (stored[k] !== undefined) b[k] = stored[k]; });
    var lines = emptyBed(id).lines;
    LINES.forEach(function (l) { lines[l] = Object.assign(lines[l], (stored.lines || {})[l] || {}); });
    b.lines = lines;
    b.o2 = Object.assign({ type: '', detail: '' }, stored.o2 || {});
    b.pi = Object.assign({ stage: '', site: '' }, stored.pi || {});
    if (!Array.isArray(b.iso)) b.iso = [];
    if (!Array.isArray(b.infusions)) b.infusions = [];
    if (!Array.isArray(b.tasks)) b.tasks = [];
    if (!b.round || typeof b.round !== 'object') b.round = {};
    return b;
  }
  function occupied(b) { return b.status !== 'empty'; }
  function hasVaso(b) { return b.infusions.some(function (i) { return VASO.indexOf(i.name) >= 0; }); }
  function flagsOf(b) {
    return {
      dnr: !!b.dnr, vaso: hasVaso(b), inf: b.infusions.length > 0, iso: b.iso.length > 0, o2: !!b.o2.type,
      fall: !!b.fall, restraints: !!b.restraints, npo: !!b.npo, out: !!(b.out && b.out.to), pend: pendingTests(b).length > 0
    };
  }
  function hasAnyData(b) {
    var e = emptyBed(b.id), x = clone(b);
    delete x.updatedAt; delete e.updatedAt; delete x.round; delete e.round; delete x.nurse; delete e.nurse;
    return JSON.stringify(x) !== JSON.stringify(e);
  }
  function setPath(obj, path, val) {
    var parts = path.split('.'), o = obj;
    for (var i = 0; i < parts.length - 1; i++) { o = o[parts[i]]; if (o === undefined) return; }
    o[parts[parts.length - 1]] = val;
  }
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return o === undefined || o === null ? undefined : o[k]; }, obj);
  }
  function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function testTask(b, name) {
    return b.tasks.filter(function (x) { return (x.text || '').toLowerCase() === name.toLowerCase() && PEND.indexOf(x.text) >= 0; })[0];
  }
  function pendingTests(b) { return PEND.filter(function (n) { var x = testTask(b, n); return x && !x.done; }); }
  function doneTests(b) { return PEND.filter(function (n) { var x = testTask(b, n); return x && x.done; }); }
  function hhmm() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function outName(b) { return b.out.to === 'other' ? (b.out.detail || t('out_other')) : t('out_' + b.out.to); }
  function outAgo(b) {
    var s = timeMin(b.out.since); if (s === null) return '';
    var m = (nowMin() - s + 1440) % 1440;
    return m < 60 ? m + 'm' : Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
  }
  function timeMin(s) { var m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  // A task is overdue if its time is within the past 12 hours (handles shifts across midnight).
  function isOverdue(task) {
    if (task.done) return false;
    var tm = timeMin(task.time); if (tm === null) return false;
    var diff = (nowMin() - tm + 1440) % 1440;
    return diff > 0 && diff <= 720;
  }
  function sortedTasks(b) {
    var base = (nowMin() - 720 + 1440) % 1440;
    return b.tasks.slice().sort(function (a, c) {
      if (a.done !== c.done) return a.done ? 1 : -1;
      var ta = timeMin(a.time), tc = timeMin(c.time);
      if (ta === null && tc === null) return 0;
      if (ta === null) return 1; if (tc === null) return -1;
      return ((ta - base + 1440) % 1440) - ((tc - base + 1440) % 1440);
    });
  }
  function infList() {
    var custom = (S.settings.customInfusions || []).filter(function (n) { return STD_INF.indexOf(n) < 0; });
    return STD_INF.concat(custom);
  }

  // ---------- Storage (IndexedDB) ----------
  var DB = {
    db: null,
    open: function () {
      return new Promise(function (res, rej) {
        var r = indexedDB.open('hdu-board', 1);
        r.onupgradeneeded = function () {
          var d = r.result;
          if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
          if (!d.objectStoreNames.contains('beds')) d.createObjectStore('beds', { keyPath: 'id' });
        };
        r.onsuccess = function () { DB.db = r.result; res(); };
        r.onerror = function () { rej(r.error); };
      });
    },
    req: function (store, mode, fn) {
      return new Promise(function (res, rej) {
        var tx = DB.db.transaction(store, mode), rq = fn(tx.objectStore(store));
        tx.oncomplete = function () { res(rq && rq.result); };
        tx.onerror = tx.onabort = function () { rej(tx.error); };
      });
    },
    get: function (store, key) { return DB.req(store, 'readonly', function (s) { return s.get(key); }); },
    all: function (store) { return DB.req(store, 'readonly', function (s) { return s.getAll(); }); },
    put: function (store, val, key) { return DB.req(store, 'readwrite', function (s) { return key === undefined ? s.put(val) : s.put(val, key); }); },
    putBeds: function (list) {
      return new Promise(function (res, rej) {
        var tx = DB.db.transaction('beds', 'readwrite'), st = tx.objectStore('beds');
        list.forEach(function (b) { st.put(b); });
        tx.oncomplete = res; tx.onerror = tx.onabort = function () { rej(tx.error); };
      });
    },
    clearAll: function () {
      return new Promise(function (res, rej) {
        var tx = DB.db.transaction(['kv', 'beds'], 'readwrite');
        tx.objectStore('kv').clear(); tx.objectStore('beds').clear();
        tx.oncomplete = res; tx.onerror = tx.onabort = function () { rej(tx.error); };
      });
    }
  };
  var dirty = {}, saveTimer = null;
  function touch(id) {
    S.beds[id].updatedAt = Date.now();
    dirty[id] = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 250);
  }
  function flush() {
    clearTimeout(saveTimer);
    var ids = Object.keys(dirty); dirty = {};
    if (!ids.length || !DB.db) return Promise.resolve();
    return DB.putBeds(ids.map(function (id) { return clone(S.beds[id]); })).catch(function (e) {
      ids.forEach(function (id) { dirty[id] = true; });
      toast('Save failed: ' + e);
    });
  }
  function saveSettings() { return DB.put('kv', clone(S.settings), 'settings'); }

  // ---------- PIN ----------
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function hashPin(pin, salt) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']).then(function (key) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: PBKDF2_ITER, hash: 'SHA-256' }, key, 256);
    }).then(hex);
  }
  function newSalt() { var a = new Uint8Array(16); crypto.getRandomValues(a); return hex(a.buffer); }

  function pinKey(d) {
    if (S.pinBusy) return;
    var waitS = Math.ceil((S.settings.waitUntil - Date.now()) / 1000);
    if (S.lockMode === 'enter' && waitS > 0) { S.pinMsg = t('pinWait', { s: waitS }); renderLock(); return; }
    if (d === 'del') { S.pinBuf = S.pinBuf.slice(0, -1); renderLock(); return; }
    if (S.pinBuf.length >= 4) return;
    S.pinBuf += d; S.pinMsg = '';
    renderLock();
    if (S.pinBuf.length === 4) setTimeout(pinSubmit, 120);
  }
  function pinSubmit() {
    var pin = S.pinBuf;
    if (S.lockMode === 'set1') { S.pinFirst = pin; S.pinBuf = ''; S.lockMode = 'set2'; renderLock(); return; }
    if (S.lockMode === 'set2') {
      if (pin !== S.pinFirst) { S.pinBuf = ''; S.pinFirst = ''; S.lockMode = 'set1'; S.pinMsg = t('pinMismatch'); renderLock(); return; }
      S.pinBusy = true;
      var salt = newSalt();
      hashPin(pin, salt).then(function (h) {
        S.settings.salt = salt; S.settings.pinHash = h; S.settings.failCount = 0; S.settings.waitUntil = 0;
        return saveSettings();
      }).then(function () { S.pinBusy = false; unlock(); });
      return;
    }
    S.pinBusy = true;
    hashPin(pin, S.settings.salt).then(function (h) {
      S.pinBusy = false;
      if (h === S.settings.pinHash) {
        S.settings.failCount = 0; S.settings.waitUntil = 0; saveSettings();
        if (S.changingPin) { S.changingPin = false; S.lockMode = 'set1'; S.pinBuf = ''; S.pinMsg = ''; renderLock(); return; }
        unlock();
      } else {
        S.settings.failCount = (S.settings.failCount || 0) + 1;
        if (S.settings.failCount >= 5) S.settings.waitUntil = Date.now() + 30000 * Math.pow(2, Math.min(S.settings.failCount - 5, 5));
        saveSettings();
        S.pinBuf = ''; S.pinMsg = t('pinWrong');
        renderLock();
        var dots = $('.pin-dots'); if (dots) { dots.classList.add('shake'); }
      }
    });
  }
  function unlock() {
    S.locked = false; S.pinBuf = ''; S.pinFirst = ''; S.pinMsg = ''; S.lastActivity = Date.now();
    S.lastRenderKey = '';
    render();
    var rm = $('#remind'); if (rm && rm.classList.contains('rm-locked')) rm.remove();
    checkReminders();
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().then(function (p) { S.persisted = p; }).catch(function () {});
    }
  }
  function lock() {
    if (S.locked) return;
    flush();
    S.locked = true; S.changingPin = false; S.lockMode = S.settings.pinHash ? 'enter' : 'set1'; S.pinBuf = ''; S.pinMsg = '';
    closeModal(false);
    render();
  }

  // ---------- Modal & toast ----------
  var modalResolve = null;
  function modal(opts) {
    return new Promise(function (res) {
      closeModal(false);
      modalResolve = res;
      $('#modal-root').innerHTML =
        '<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true">' +
        '<h3>' + opts.title + '</h3>' + (opts.msg ? '<p>' + esc(opts.msg) + '</p>' : '') +
        '<div class="modal-btns">' +
        (opts.noCancel ? '' : '<button class="btn" data-m="0">' + esc(opts.cancel || t('cancel')) + '</button>') +
        '<button class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-m="1">' + esc(opts.ok || t('ok')) + '</button>' +
        '</div></div></div>';
    });
  }
  function closeModal(val) {
    var root = $('#modal-root'); if (root) root.innerHTML = '';
    if (modalResolve) { var r = modalResolve; modalResolve = null; r(val); }
  }
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    el.textContent = msg; el.className = 'show';
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.className = ''; }, 2200);
  }
  // Toast with an Undo button (stays 7 s)
  var undoFn = null;
  function toastUndo(msg, fn) {
    var el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    undoFn = fn;
    el.innerHTML = esc(msg) + ' <button class="toast-undo" data-act="undo">↶ ' + esc(t('undo')) + '</button>';
    el.className = 'show with-btn';
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.className = ''; undoFn = null; }, 7000);
  }

  // ---------- Routing ----------
  function parseRoute() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/'), v = parts[0], arg = decodeURIComponent(parts[1] || '');
    if (v === 'bed' && BEDS.indexOf(arg) >= 0) return { view: 'bed', bed: arg };
    if (['rounds', 'handover', 'settings', 'assign', 'bedside'].indexOf(v) >= 0) return { view: v };
    return { view: 'home' };
  }
  function go(hash) { if (location.hash === hash) { S.route = parseRoute(); render(); } else location.hash = hash; }

  // ---------- Rendering ----------
  function render() {
    document.documentElement.lang = S.settings.lang;
    document.documentElement.dir = S.settings.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = 'HDU Board';
    if (S.locked) { renderLock(); return; }
    var key = S.route.view + '|' + (S.route.bed || '');
    var same = key === S.lastRenderKey, y = window.scrollY;
    var body;
    switch (S.route.view) {
      case 'bed': body = viewBed(S.beds[S.route.bed]); break;
      case 'rounds': body = viewRounds(); break;
      case 'handover': body = viewHandover(); break;
      case 'settings': body = viewSettings(); break;
      case 'assign': body = viewAssign(); break;
      case 'bedside': body = viewBedside(); break;
      default: body = viewHome();
    }
    $('#app').innerHTML = header() + '<main class="main view-' + S.route.view + '">' + body + '</main>';
    S.lastRenderKey = key;
    window.scrollTo(0, same ? y : 0);
  }

  function renderLock() {
    var title = S.lockMode === 'set1' ? t('pinSet') : S.lockMode === 'set2' ? t('pinConfirm') : t('pinEnter');
    var dots = '';
    for (var i = 0; i < 4; i++) dots += '<span class="dot' + (i < S.pinBuf.length ? ' on' : '') + '"></span>';
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
    var pad = keys.map(function (k) {
      if (!k) return '<span></span>';
      return '<button class="key' + (k === 'del' ? ' key-del' : '') + '" data-act="pin" data-v="' + k + '" aria-label="' + (k === 'del' ? 'delete' : k) + '">' + (k === 'del' ? '⌫' : k) + '</button>';
    }).join('');
    $('#app').innerHTML =
      '<div class="lock">' +
      '<div class="lock-lang"><button class="btn btn-small" data-act="lang">' + (S.settings.lang === 'ar' ? 'English' : 'عربي') + '</button></div>' +
      '<div class="lock-logo">🏥</div><h1>HDU Board</h1>' +
      '<p class="lock-title">' + esc(title) + '</p>' +
      '<div class="pin-dots" dir="ltr">' + dots + '</div>' +
      '<p class="pin-msg">' + esc(S.pinMsg) + '</p>' +
      '<div class="keypad" dir="ltr">' + pad + '</div>' +
      (S.lockMode === 'enter' && !S.changingPin ? '<button class="link" data-act="forgot">' + esc(t('forgot')) + '</button>' : '') +
      (S.changingPin || (S.lockMode !== 'enter' && S.settings.pinHash) ? '<button class="link" data-act="pinCancel">' + esc(t('cancel')) + '</button>' : '') +
      '<p class="lock-note">🔒 ' + esc(t('privacyNote')) + '</p>' +
      '</div>';
    S.lastRenderKey = '';
  }

  function header() {
    var v = S.route.view;
    var tab = function (view, hash, label, icon) {
      var active = v === view || (view === 'home' && (v === 'bed' || v === 'assign'));
      return '<a class="tab' + (active ? ' active' : '') + '" href="' + hash + '"><span class="tab-ic">' + icon + '</span>' + esc(label) + '</a>';
    };
    return '<header class="top">' +
      '<div class="brand">🏥 <span>' + esc(t('appName')) + '</span></div>' +
      '<nav class="tabs">' +
      tab('home', '#/', t('home'), '▦') + tab('bedside', '#/bedside', t('bedside'), '♥') + tab('rounds', '#/rounds', t('rounds'), '✓') +
      tab('handover', '#/handover', t('handover'), '⇄') + tab('settings', '#/settings', t('settings'), '⚙') +
      '</nav>' +
      '<div class="top-actions">' +
      (S.updateReady ? '<button class="btn btn-small btn-update" data-act="reloadApp">⟳ ' + esc(t('updateReady')) + '</button>' : '') +
      '<button class="btn btn-small" data-act="lang">' + (S.settings.lang === 'ar' ? 'EN' : 'ع') + '</button>' +
      '<button class="btn btn-small btn-lock" data-act="lock">🔒 ' + esc(t('lock')) + '</button>' +
      '</div></header>';
  }

  function counts() {
    var c = { occ: 0, red: 0, yellow: 0, green: 0, empty: 0, dnr: 0, vaso: 0, out: 0 };
    BEDS.forEach(function (id) {
      var b = S.beds[id];
      c[b.status]++;
      if (occupied(b)) c.occ++;
      if (b.dnr) c.dnr++;
      if (hasVaso(b)) c.vaso++;
      if (b.out.to) c.out++;
    });
    return c;
  }

  var FLAG_CHIP = {
    dnr: function () { return '<span class="chip c-dnr">DNR</span>'; },
    vaso: function () { return '<span class="chip c-vaso">⚠️ VASO</span>'; },
    inf: function (b) { return '<span class="chip c-inf">💉' + (b.infusions.length > 1 ? ' ' + b.infusions.length : '') + '</span>'; },
    iso: function (b) { return '<span class="chip c-iso">🦠 ISO ' + b.iso.map(function (x) { return x[0].toUpperCase(); }).join('/') + '</span>'; },
    o2: function () { return '<span class="chip c-o2">O₂</span>'; },
    fall: function () { return '<span class="chip c-fall">⬇ FALL</span>'; },
    restraints: function () { return '<span class="chip c-rst">⛓ RST</span>'; },
    npo: function () { return '<span class="chip c-npo">🚫 NPO</span>'; },
    pend: function (b) { return '<span class="chip c-pend">⏳ ' + esc(pendingTests(b).join(', ')) + '</span>'; },
    out: function (b) { return '<span class="chip c-out">🚶 ' + esc(outName(b)) + (b.out.since ? ' · ' + esc(outAgo(b)) : '') + '</span>'; }
  };
  function flagLabel(k) {
    return { dnr: 'DNR', vaso: '⚠️ ' + t('vasoBeds'), inf: '💉 ' + t('infusions'), iso: '🦠 ' + t('isolation'), o2: 'O₂',
      fall: '⬇ ' + t('fall'), restraints: '⛓ ' + t('restraints'), npo: '🚫 NPO', out: '🚶 ' + t('offUnit'), pend: '⏳ ' + t('pendInv') }[k];
  }
  function chips(b) {
    var f = flagsOf(b);
    var d = doneTests(b);
    return FLAGS.filter(function (k) { return f[k]; }).map(function (k) { return FLAG_CHIP[k](b); }).join('') +
      (d.length ? '<span class="chip c-tdone">✓ ' + esc(d.join(', ')) + '</span>' : '');
  }
  function matchesFilter(b) {
    var f = S.filter;
    if (!f.kind) return true;
    if (f.kind === 'color') return b.status === f.v;
    if (f.kind === 'occ') return occupied(b);
    return flagsOf(b)[f.v];
  }
  function isFilter(kind, v) { return S.filter.kind === kind && S.filter.v === v; }

  // ----- Home -----
  function viewHome() {
    var c = counts();
    var tile = function (kind, v, num, label, cls) {
      return '<button class="tile ' + cls + (isFilter(kind, v) ? ' sel' : '') + '" data-act="filter" data-kind="' + kind + '" data-v="' + v + '">' +
        '<span class="tile-n">' + num + '</span><span class="tile-l">' + esc(label) + '</span></button>';
    };
    var summary = '<section class="summary">' +
      tile('occ', 'occ', c.occ + '<small>/' + BEDS.length + '</small>', t('occupied'), 't-occ') +
      tile('color', 'red', c.red, t('red'), 't-red') +
      tile('color', 'yellow', c.yellow, t('yellow'), 't-yellow') +
      tile('color', 'green', c.green, t('green'), 't-green') +
      tile('color', 'empty', c.empty, t('empty'), 't-empty') +
      tile('flag', 'dnr', c.dnr, 'DNR', 't-dnr') +
      tile('flag', 'vaso', c.vaso, '⚠️ ' + t('vasoBeds'), 't-vaso') +
      tile('flag', 'out', c.out, '🚶 ' + t('offUnit'), 't-out') +
      '</section>';
    var fbar = '<section class="filterbar"><span class="fb-label">' + esc(t('filterBy')) + ':</span>' +
      FLAGS.map(function (k) {
        return '<button class="fchip' + (isFilter('flag', k) ? ' sel' : '') + '" data-act="filter" data-kind="flag" data-v="' + k + '">' + esc(flagLabel(k)) + '</button>';
      }).join('') +
      (S.filter.kind ? '<button class="fchip fchip-clear" data-act="filter" data-kind="" data-v="">✕ ' + esc(t('clearFilter')) + '</button>' : '') +
      '</section>';
    var grid = BED_GROUPS.map(function (g) {
      return '<div class="bed-row">' + g.map(function (id) { return card(S.beds[id]); }).join('') + '</div>';
    }).join('');
    return summary + fbar + '<section class="grid">' + grid + '</section>' +
      '<div class="home-foot"><a class="btn" href="#/assign">👤 ' + esc(t('assign')) + '</a>' +
      '<button class="btn" data-act="newShift">🔄 ' + esc(t('newShift')) + '</button></div>';
  }

  // ----- Nurse assignment -----
  function staffList() { return S.settings.staff || []; }
  function viewAssign() {
    var staff = staffList(), sel = S.assignNurse;
    if (sel && sel !== '\u0000' && staff.indexOf(sel) < 0) sel = S.assignNurse = null;
    var countFor = function (n) { return BEDS.filter(function (id) { return S.beds[id].nurse === n; }).length; };
    var chipsH = staff.map(function (n) {
      var c = countFor(n);
      if (S.staffEdit) return '<span class="ichip on staff-chip"><bdi>' + esc(n) + '</bdi> ' +
        '<button class="preg-t' + (isPreg(n) ? ' on' : '') + '" data-act="staffPreg" data-v="' + esc(n) + '">🤰 ' + esc(t('pregnant')) + '</button>' +
        '<button class="x" data-act="staffDel" data-v="' + esc(n) + '" aria-label="' + esc(t('remove')) + '">✕</button></span>';
      return '<button class="ichip staff-chip' + (sel === n ? ' on' : '') + '" data-act="staffPick" data-v="' + esc(n) + '"><bdi>' + esc(n) + '</bdi>' + (isPreg(n) ? ' 🤰' : '') +
        (c ? ' <span class="cnt">' + c + '</span>' : '') + '</button>';
    }).join('');
    if (!S.staffEdit && staff.length) chipsH += '<button class="ichip staff-chip staff-none' + (sel === '\u0000' ? ' on' : '') + '" data-act="staffPick" data-v="">✕ ' + esc(t('unassign')) + '</button>';
    var h = '<section class="panel"><div class="assign-head"><h2>👤 ' + esc(t('staff')) + '</h2>' +
      (staff.length ? '<button class="btn btn-small" data-act="staffEdit">' + esc(S.staffEdit ? t('done') : t('editList')) + '</button>' : '') + '</div>' +
      (staff.length ? '<div class="inf-chips staff-chips">' + chipsH + '</div>' : '<p class="muted">' + esc(t('staffEmpty')) + '</p>') +
      '<div class="task-add staff-add"><input id="staffName" type="text" dir="auto" maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + esc(t('staffPh')) + '">' +
        '<button class="btn btn-primary" data-act="staffAdd">+ ' + esc(t('staffAdd')) + '</button></div>' +
      '</section>';
    if (staff.length && !S.staffEdit) h += viewAuto(staff);
    if (staff.length && !S.staffEdit) {
      h += '<p class="assign-hint">' + esc(t('assignHint')) + '</p><section class="assign-grid">' + BED_GROUPS.map(function (g) {
        return '<div class="bed-row">' + g.map(function (id) {
          var b = S.beds[id], mine = sel && sel !== '\u0000' && b.nurse === sel;
          return '<button class="abed s-' + b.status + (mine ? ' mine' : '') + '" data-act="assignBed" data-bed="' + esc(id) + '">' + bid(id) +
            '<span class="abed-n">' + (b.nurse ? '<bdi>' + esc(b.nurse) + '</bdi>' : '—') + '</span></button>';
        }).join('') + '</div>';
      }).join('') + '</section>' +
        '<div class="home-foot"><button class="btn" data-act="clearAssign">' + esc(t('clearAssign')) + '</button></div>';
    }
    return h;
  }
  // ----- Auto assignment: balanced load, pregnancy/isolation rule, keep nearby beds together -----
  function isPreg(n) { return !!((S.settings.staffInfo || {})[n] || {}).preg; }
  function onDuty() { var s = staffList(); return (S.settings.onDuty || []).filter(function (n) { return s.indexOf(n) >= 0; }); }
  function bedLoad(b) { return ({ red: 3, yellow: 2, green: 1 }[b.status] || 0) + (hasVaso(b) ? 1 : 0); }
  function groupOf(id) { for (var i = 0; i < BED_GROUPS.length; i++) if (BED_GROUPS[i].indexOf(id) >= 0) return i; return -1; }
  function autoAssign(nurses) {
    var load = {}, beds = {}, map = {}, unassigned = [];
    nurses.forEach(function (n) { load[n] = 0; beds[n] = []; });
    var list = BEDS.filter(function (id) { return occupied(S.beds[id]); }).sort(function (a, c) {
      var A = S.beds[a], C = S.beds[c];
      // constrained (isolation) beds first, then heaviest first, then board order
      return (C.iso.length > 0) - (A.iso.length > 0) || bedLoad(C) - bedLoad(A) || BEDS.indexOf(a) - BEDS.indexOf(c);
    });
    list.forEach(function (id) {
      var b = S.beds[id], g = groupOf(id);
      var ok = nurses.filter(function (n) { return !(b.iso.length && isPreg(n)); });
      if (!ok.length) { unassigned.push(id); return; }
      ok.sort(function (x, y) {
        var nx = beds[x].some(function (k) { return groupOf(k) === g; }) ? 0.6 : 0;
        var ny = beds[y].some(function (k) { return groupOf(k) === g; }) ? 0.6 : 0;
        return (load[x] - nx) - (load[y] - ny) || beds[x].length - beds[y].length || nurses.indexOf(x) - nurses.indexOf(y);
      });
      var n = ok[0]; map[id] = n; beds[n].push(id); load[n] += bedLoad(b);
    });
    // Tidy-up: swap beds of equal load between nurses when it puts each nurse's beds in fewer rooms.
    var spread = function (arr) { var s = {}; arr.forEach(function (k) { s[groupOf(k)] = 1; }); return Object.keys(s).length; };
    var allowed = function (id, n) { return !(S.beds[id].iso.length && isPreg(n)); };
    for (var pass = 0, improved = true; improved && pass < 60; pass++) {
      improved = false;
      for (var i = 0; i < nurses.length && !improved; i++) for (var j = i + 1; j < nurses.length && !improved; j++) {
        var x = nurses[i], y = nurses[j];
        for (var a = 0; a < beds[x].length && !improved; a++) for (var c = 0; c < beds[y].length && !improved; c++) {
          var p = beds[x][a], q = beds[y][c];
          if (bedLoad(S.beds[p]) !== bedLoad(S.beds[q]) || !allowed(p, y) || !allowed(q, x)) continue;
          var before = spread(beds[x]) + spread(beds[y]);
          var nx = beds[x].slice(), ny = beds[y].slice(); nx[a] = q; ny[c] = p;
          if (spread(nx) + spread(ny) < before) { beds[x] = nx; beds[y] = ny; map[q] = x; map[p] = y; improved = true; }
        }
      }
    }
    nurses.forEach(function (n) { beds[n].sort(function (a, c) { return BEDS.indexOf(a) - BEDS.indexOf(c); }); });
    return { map: map, load: load, beds: beds, unassigned: unassigned };
  }
  function viewAuto(staff) {
    var duty = onDuty(), p = S.proposal;
    var h = '<section class="panel auto-panel"><h2>⚡ ' + esc(t('autoTitle')) + '</h2>' +
      '<p class="muted small">' + esc(t('loadRule')) + '</p>' +
      '<p class="small"><b>' + esc(t('onDutyHint')) + '</b></p><div class="inf-chips staff-chips">' +
      staff.map(function (n) {
        return '<button class="ichip staff-chip duty' + (duty.indexOf(n) >= 0 ? ' on' : '') + '" data-act="dutyToggle" data-v="' + esc(n) + '"><bdi>' + esc(n) + '</bdi>' + (isPreg(n) ? ' 🤰' : '') + '</button>';
      }).join('') + '</div>' +
      '<button class="btn btn-primary auto-go" data-act="autoSuggest">⚡ ' + esc(t('suggest')) + '</button>';
    if (p) {
      h += '<div class="proposal">' + p.nurses.map(function (n) {
        return '<div class="prow"><span class="pname"><bdi>' + esc(n) + '</bdi>' + (isPreg(n) ? ' 🤰' : '') + '</span>' +
          '<span class="pbeds">' + (p.beds[n].length ? p.beds[n].map(function (id) {
            var b = S.beds[id];
            return '<span class="pbed s-' + b.status + '">' + bid(id) + (b.iso.length ? ' 🦠' : '') + (hasVaso(b) ? ' ⚠️' : '') + '</span>';
          }).join('') : '—') + '</span>' +
          '<span class="pload">' + esc(t('loadLbl')) + ' ' + p.load[n] + '</span></div>';
      }).join('') +
        (p.unassigned.length ? '<p class="warn">⚠️ ' + esc(t('unassignedWarn', { beds: p.unassigned.join(', ') })) + '</p>' : '') +
        '<button class="btn btn-primary auto-go" data-act="autoApply">✓ ' + esc(t('applyAssign')) + '</button></div>';
    }
    return h + '</section>';
  }
  function clearAssignments() {
    BEDS.forEach(function (id) { if (S.beds[id].nurse) { S.beds[id].nurse = ''; touch(id); } });
  }
  function card(b) {
    var pend = b.tasks.filter(function (x) { return !x.done; });
    var od = pend.filter(isOverdue).length;
    var dim = S.filter.kind && !matchesFilter(b) ? ' dim' : '';
    var inner = '<div class="card-top">' + bid(b.id) + '<span class="st">' + esc(t(b.status)) + '</span></div>';
    if (occupied(b) || hasAnyData(b)) {
      inner += (b.diagnosis ? '<div class="dx">' + esc(b.diagnosis) + '</div>' : '') +
        (b.nurse ? '<div class="nurse">👤 ' + esc(b.nurse) + '</div>' : '') +
        '<div class="chips">' + chips(b) + '</div>' +
        (pend.length ? '<div class="tmini' + (od ? ' od' : '') + '">⏱ ' + esc(t('pending', { n: pend.length })) + (od ? ' · ' + od + ' ' + esc(t('overdue')) : '') + '</div>' : '');
    } else if (b.nurse) {
      inner += '<div class="nurse">👤 ' + esc(b.nurse) + '</div>';
    }
    return '<div class="card s-' + b.status + (b.out.to ? ' is-out' : '') + dim + '" role="button" tabindex="0" data-act="open" data-bed="' + esc(b.id) + '">' + inner + '</div>';
  }

  // ----- Bed page -----
  function seg(field, options, current, labelFn, extraCls) {
    return '<div class="seg ' + (extraCls || '') + '">' + options.map(function (o) {
      var val = o.v, sel = String(current) === String(val);
      return '<button class="segb' + (sel ? ' sel' : '') + (o.cls ? ' ' + o.cls : '') + '" data-act="set" data-f="' + field + '" data-v="' + esc(val) + '"' +
        (o.type ? ' data-type="' + o.type + '"' : '') + '>' + esc(labelFn ? labelFn(o) : o.label) + '</button>';
    }).join('') + '</div>';
  }
  function toggleBtn(field, on, label, cls) {
    return '<button class="tog' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-act="toggle" data-f="' + field + '" aria-pressed="' + !!on + '">' +
      '<span class="tog-box">' + (on ? '✓' : '') + '</span>' + esc(label) + '</button>';
  }
  function viewBed(b) {
    var idx = BEDS.indexOf(b.id);
    var prevId = BEDS[(idx - 1 + BEDS.length) % BEDS.length], nextId = BEDS[(idx + 1) % BEDS.length];
    var h = '';
    h += '<div class="bed-head s-' + b.status + '">' +
      '<a class="btn btn-small" href="#/">' + (S.settings.lang === 'ar' ? '→' : '←') + ' ' + esc(t('back')) + '</a>' +
      '<div class="bed-title"><span class="muted">' + esc(t('bed')) + '</span> ' + bid(b.id) + '</div>' +
      '<div class="bed-nav"><a class="btn btn-small" href="#/bed/' + encodeURIComponent(prevId) + '">‹ ' + bid(prevId) + '</a>' +
      '<a class="btn btn-small" href="#/bed/' + encodeURIComponent(nextId) + '">' + bid(nextId) + ' ›</a></div></div>';

    // Status
    h += '<section class="panel"><h2>' + esc(t('status')) + '</h2><div class="status-btns">' +
      STATUSES.map(function (s) {
        return '<button class="stb stb-' + s + (b.status === s ? ' sel' : '') + '" data-act="status" data-v="' + s + '">' + esc(t(s)) + '</button>';
      }).join('') + '</div></section>';

    // Off unit (imaging, OR, etc.)
    if (occupied(b)) {
      var o = b.out;
      h += '<section class="panel out-panel' + (o.to ? ' is-out' : '') + '"><h2>🚶 ' + esc(o.to ? t('offUnitNow') : t('offUnit')) +
        (o.to && o.since ? ' <span class="muted small">' + esc(t('since')) + ' <bdi dir="ltr">' + esc(o.since) + '</bdi> (' + esc(outAgo(b)) + ')</span>' : '') + '</h2>' +
        '<div class="seg">' + OUT.map(function (k) {
          return '<button class="segb' + (o.to === k ? ' sel' : '') + '" data-act="outSet" data-v="' + k + '">' + esc(t('out_' + k)) + '</button>';
        }).join('') + '</div>' +
        (o.to === 'other' ? '<label class="fld out-detail"><input type="text" dir="auto" data-f="out.detail" value="' + esc(o.detail) + '" placeholder="' + esc(t('outWhere')) + '" maxlength="30" autocomplete="off"></label>' : '') +
        (o.to ? '<button class="btn btn-primary out-back" data-act="outBack">✓ ' + esc(t('returned')) + '</button>' : '') +
        '</section>';
    }

    // Pending tests: tap = pending, tap = done, tap = clear
    if (occupied(b)) {
      h += '<section class="panel pend-panel"><h2>⏳ ' + esc(t('pendInv')) + ' <span class="muted small">' + esc(t('pendHint')) + '</span></h2><div class="seg">' +
        PEND.map(function (n) {
          var x = testTask(b, n), st = !x ? '' : x.done ? ' tdone' : ' tpend';
          return '<button class="segb pendb' + st + '" data-act="pendTap" data-v="' + esc(n) + '" dir="ltr">' +
            (!x ? '' : x.done ? '✓ ' : '⏳ ') + esc(n) + '</button>';
        }).join('') + '</div></section>';
    }

    // Basics
    h += '<section class="panel two"><label class="fld"><span>' + esc(t('nurse')) + '</span>' +
      '<input type="text" dir="auto" data-f="nurse" list="staffDl" value="' + esc(b.nurse) + '" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="40">' +
      '<datalist id="staffDl">' + staffList().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist></label>' +
      '<label class="fld"><span>' + esc(t('diagnosis')) + '</span>' +
      '<input type="text" dir="auto" data-f="diagnosis" value="' + esc(b.diagnosis) + '" autocomplete="off" maxlength="80"></label></section>';

    // DNR + isolation
    h += '<section class="panel two">' +
      '<div><h2>DNR</h2>' + seg('dnr', [{ v: false, label: t('no'), type: 'bool' }, { v: true, label: t('yes'), type: 'bool', cls: 'dnr-yes' }], b.dnr, null, 'big') + '</div>' +
      '<div><h2>' + esc(t('isolation')) + '</h2><div class="seg big">' +
      '<button class="segb' + (b.iso.length ? '' : ' sel') + '" data-act="iso" data-v="none">' + esc(t('none')) + '</button>' +
      ISO.map(function (k) { return '<button class="segb' + (b.iso.indexOf(k) >= 0 ? ' sel iso-on' : '') + '" data-act="iso" data-v="' + k + '">' + esc(t(k)) + '</button>'; }).join('') +
      '</div></div></section>';

    // Oxygen
    h += '<section class="panel"><h2>' + esc(t('oxygen')) + '</h2><div class="seg wrap">' +
      '<button class="segb' + (b.o2.type ? '' : ' sel') + '" data-act="set" data-f="o2.type" data-v="">' + esc(t('none')) + '</button>' +
      O2.map(function (k) { return '<button class="segb' + (b.o2.type === k ? ' sel' : '') + '" data-act="set" data-f="o2.type" data-v="' + k + '">' + esc(t('o2_' + k)) + '</button>'; }).join('') +
      '</div>' + (b.o2.type ? '<label class="fld inline"><span>' + esc(t('o2Detail')) + '</span><input type="text" dir="auto" data-f="o2.detail" value="' + esc(b.o2.detail) + '" autocomplete="off" maxlength="40"></label>' : '') +
      '</section>';

    // Safety
    h += '<section class="panel"><h2>' + esc(t('safety')) + '</h2><div class="togs">' +
      toggleBtn('fall', b.fall, t('fall')) + toggleBtn('restraints', b.restraints, t('restraints')) + toggleBtn('npo', b.npo, t('npo')) +
      '</div><h3>' + esc(t('pi')) + '</h3><div class="seg wrap">' +
      '<button class="segb' + (b.pi.stage ? '' : ' sel') + '" data-act="set" data-f="pi.stage" data-v="">' + esc(t('none')) + '</button>' +
      PI_STAGES.map(function (s) {
        var lbl = s === 'U' ? t('stage_U') : s === 'DTI' ? t('stage_DTI') : t('stage') + ' ' + s;
        return '<button class="segb' + (b.pi.stage === s ? ' sel' : '') + '" data-act="set" data-f="pi.stage" data-v="' + s + '">' + esc(lbl) + '</button>';
      }).join('') + '</div>' +
      (b.pi.stage ? '<label class="fld inline"><span>' + esc(t('piSite')) + '</span><input type="text" dir="auto" data-f="pi.site" value="' + esc(b.pi.site) + '" autocomplete="off" maxlength="60"></label>' : '') +
      '</section>';

    // Lines
    h += '<section class="panel"><h2>' + esc(t('lines')) + '</h2><div class="lines">' +
      LINES.map(function (l) {
        var ln = b.lines[l];
        return '<div class="line-row">' + toggleBtn('lines.' + l + '.on', ln.on, t(l)) +
          (ln.on ? '<input type="text" dir="auto" class="line-detail" placeholder="' + esc(t('lineDetail')) + '" data-f="lines.' + l + '.detail" value="' + esc(ln.detail) + '" autocomplete="off" maxlength="60">' : '') +
          '</div>';
      }).join('') + '</div></section>';

    // Infusions
    var selected = b.infusions.map(function (i) { return i.name; });
    h += '<section class="panel"><h2>💉 ' + esc(t('infusions')) + '</h2><div class="inf-chips">' +
      infList().map(function (n) {
        var on = selected.indexOf(n) >= 0;
        return '<button class="ichip' + (on ? ' on' : '') + (VASO.indexOf(n) >= 0 ? ' vaso' : '') + '" data-act="inf" data-v="' + esc(n) + '" dir="ltr">' +
          (VASO.indexOf(n) >= 0 ? '⚠️ ' : '') + esc(n) + '</button>';
      }).join('') + '</div>' +
      '<div class="inf-other"><input type="text" id="otherInf" placeholder="' + esc(t('otherPh')) + '" autocomplete="off" maxlength="40" dir="auto">' +
      '<button class="btn" data-act="infOther">+ ' + esc(t('other').replace('…', '')) + '</button></div>' +
      (b.infusions.length ? '<div class="inf-list">' + b.infusions.map(function (inf, i) {
        return '<div class="inf-item' + (VASO.indexOf(inf.name) >= 0 ? ' vaso' : '') + '">' +
          '<div class="inf-name" dir="ltr">' + (VASO.indexOf(inf.name) >= 0 ? '⚠️ ' : '💉 ') + esc(inf.name) + '</div>' +
          '<label class="fld sm"><span>' + esc(t('rate')) + ' <em>(' + esc(t('optional')) + ')</em></span><input type="text" dir="ltr" data-f="infusions.' + i + '.rate" value="' + esc(inf.rate) + '" placeholder="' + esc(t('ratePh')) + '" autocomplete="off" maxlength="30"></label>' +
          '<label class="fld sm"><span>' + esc(t('conc')) + ' <em>(' + esc(t('optional')) + ')</em></span><input type="text" dir="ltr" data-f="infusions.' + i + '.conc" value="' + esc(inf.conc) + '" placeholder="' + esc(t('concPh')) + '" autocomplete="off" maxlength="30"></label>' +
          '<button class="btn btn-small btn-ghost-danger" data-act="infDel" data-i="' + i + '" aria-label="' + esc(t('remove')) + '">✕</button>' +
          '</div>';
      }).join('') + '</div>' : '') +
      '</section>';

    // Tasks
    h += '<section class="panel"><h2>⏱ ' + esc(t('tasks')) + '</h2>' +
      '<div class="task-add"><select id="tCat">' + TASK_CATS.map(function (c) { return '<option value="' + c + '">' + esc(t('task_' + c)) + '</option>'; }).join('') + '</select>' +
      '<input type="text" dir="auto" id="tText" placeholder="' + esc(t('taskPh')) + '" autocomplete="off" maxlength="80">' +
      '<input type="time" id="tTime">' +
      '<button class="btn btn-primary" data-act="taskAdd">+ ' + esc(t('addTask')) + '</button></div>' +
      taskList(b, true) + '</section>';

    // Handover
    h += '<section class="panel"><h2>' + esc(t('handoverNotes')) + '</h2>' +
      '<textarea dir="auto" data-f="handover" rows="4" placeholder="' + esc(t('handoverPh')) + '">' + esc(b.handover) + '</textarea></section>';

    h += '<section class="panel danger-zone"><button class="btn btn-danger btn-wide" data-act="clearBed" data-bed="' + esc(b.id) + '">🧹 ' + esc(t('clearBed')) + '</button>' +
      '<p class="muted small">🔒 ' + esc(t('privacyNote')) + '</p></section>';
    return h;
  }
  function taskList(b, editable) {
    if (!b.tasks.length) return '<p class="muted">' + esc(t('noTasks')) + '</p>';
    return '<ul class="tasks">' + sortedTasks(b).map(function (tk) {
      var od = isOverdue(tk);
      return '<li class="task' + (tk.done ? ' done' : '') + (od ? ' od' : '') + '">' +
        '<button class="tchk" data-act="taskDone" data-bed="' + esc(b.id) + '" data-id="' + tk.id + '" aria-pressed="' + !!tk.done + '">' + (tk.done ? '✓' : '') + '</button>' +
        '<span class="ttime" dir="ltr">' + esc(tk.time || '--:--') + '</span>' +
        '<span class="tcat tc-' + tk.cat + '">' + esc(t('task_' + tk.cat)) + '</span>' +
        '<span class="ttext">' + esc(tk.text) + (od ? ' <b class="od-tag">' + esc(t('overdue')) + '</b>' : '') + '</span>' +
        (editable ? '<button class="btn btn-small btn-ghost-danger" data-act="taskDel" data-id="' + tk.id + '" aria-label="' + esc(t('remove')) + '">✕</button>' : '') +
        '</li>';
    }).join('') + '</ul>';
  }

  // ----- Rounds -----
  function roundBeds() { return BEDS.filter(function (id) { return !S.skipEmpty || occupied(S.beds[id]); }); }
  function roundLeft(id) { var r = S.beds[id].round; return ROUND_ITEMS.filter(function (k) { return !r[k]; }).length; }
  function viewRounds() {
    var list = roundBeds();
    var doneN = list.filter(function (id) { return roundLeft(id) === 0; }).length;
    var h = '<section class="panel round-top"><div class="round-prog"><div class="bar"><span style="width:' + (list.length ? Math.round(doneN / list.length * 100) : 0) + '%"></span></div>' +
      '<b>' + esc(t('roundDone', { n: doneN, t: list.length })) + '</b></div>' +
      toggleBtnRaw('skipEmpty', S.skipEmpty, t('skipEmpty')) + '</section>';
    if (!list.length) return h + '<p class="muted center">' + esc(t('noBeds')) + '</p>';
    if (!S.roundBed || list.indexOf(S.roundBed) < 0) {
      S.roundBed = list.filter(function (id) { return roundLeft(id) > 0; })[0] || list[0];
    }
    var left = list.filter(function (id) { return roundLeft(id) > 0; });
    h += '<section class="panel"><h3>' + esc(t('remaining')) + ' (' + left.length + ')</h3><div class="rchips">' +
      (left.length ? '' : '<span class="all-done">' + esc(t('allDone')) + '</span>') +
      list.map(function (id) {
        var l = roundLeft(id), b = S.beds[id];
        return '<button class="rchip s-' + b.status + (l === 0 ? ' rdone' : '') + (id === S.roundBed ? ' cur' : '') + '" data-act="roundGo" data-bed="' + esc(id) + '">' +
          bid(id) + (l === 0 ? ' ✓' : '') + '</button>';
      }).join('') + '</div></section>';

    var b = S.beds[S.roundBed], i = list.indexOf(S.roundBed);
    h += '<section class="panel round-bed s-' + b.status + '">' +
      '<div class="rb-head"><div class="rb-id">' + bid(b.id) + '<span class="st">' + esc(t(b.status)) + '</span></div>' +
      '<div class="rb-info">' + (b.diagnosis ? '<div class="dx">' + esc(b.diagnosis) + '</div>' : '') +
      (b.nurse ? '<div class="nurse">👤 ' + esc(b.nurse) + '</div>' : '') + '<div class="chips">' + chips(b) + '</div></div>' +
      '<a class="btn btn-small" href="#/bed/' + encodeURIComponent(b.id) + '">' + esc(t('openBed')) + '</a></div>' +
      '<div class="rlist">' + ROUND_ITEMS.map(function (k) {
        var on = !!b.round[k];
        return '<button class="ritem' + (on ? ' on' : '') + '" data-act="roundTick" data-k="' + k + '"><span class="tog-box">' + (on ? '✓' : '') + '</span>' + esc(t('r_' + k)) + '</button>';
      }).join('') + '</div>' +
      '<p class="rleft">' + (roundLeft(b.id) ? esc(t('itemsLeft', { n: roundLeft(b.id) })) : '✓') + '</p>' +
      (b.tasks.some(function (x) { return !x.done; }) ? '<h3>⏱ ' + esc(t('tasks')) + '</h3>' + taskList({ id: b.id, tasks: b.tasks.filter(function (x) { return !x.done; }) }, false) : '') +
      '<div class="rnav"><button class="btn btn-big" data-act="roundGo" data-bed="' + esc(list[(i - 1 + list.length) % list.length]) + '">' + (S.settings.lang === 'ar' ? '→ ' : '← ') + esc(t('prev')) + '</button>' +
      '<button class="btn btn-big btn-primary" data-act="roundNext">' + esc(t('next')) + (S.settings.lang === 'ar' ? ' ←' : ' →') + '</button></div>' +
      '</section>';
    return h;
  }
  function toggleBtnRaw(key, on, label) {
    return '<button class="tog' + (on ? ' on' : '') + '" data-act="uiToggle" data-k="' + key + '"><span class="tog-box">' + (on ? '✓' : '') + '</span>' + esc(label) + '</button>';
  }

  // ----- Handover -----
  function viewHandover() {
    var c = counts();
    var now = new Date();
    var h = '<section class="panel ho-head"><div><h2>' + esc(t('handoverTitle')) + '</h2>' +
      '<p class="muted">' + esc(t('generated')) + ': <bdi dir="ltr">' + now.toLocaleDateString('en-GB') + ' ' + now.toTimeString().slice(0, 5) + '</bdi></p></div>' +
      '<div class="ho-sum">' +
      '<span>' + esc(t('occupied')) + ' <b>' + c.occ + '/' + BEDS.length + '</b></span>' +
      '<span class="p-red">' + esc(t('red')) + ' <b>' + c.red + '</b></span>' +
      '<span class="p-yellow">' + esc(t('yellow')) + ' <b>' + c.yellow + '</b></span>' +
      '<span class="p-green">' + esc(t('green')) + ' <b>' + c.green + '</b></span>' +
      '<span class="p-empty">' + esc(t('empty')) + ' <b>' + c.empty + '</b></span>' +
      '<span class="p-dnr">DNR <b>' + c.dnr + '</b></span>' +
      '<span class="p-vaso">⚠️ ' + esc(t('vasoBeds')) + ' <b>' + c.vaso + '</b></span>' +
      '</div><button class="btn no-print" data-act="print">🖨 ' + esc(t('print')) + '</button></section>';
    var empties = [];
    BEDS.forEach(function (id) {
      var b = S.beds[id];
      if (!occupied(b) && !hasAnyData(b)) { empties.push(id); return; }
      h += hoBlock(b);
    });
    if (empties.length) h += '<section class="panel ho-empty"><b>' + esc(t('emptyBeds')) + ' (' + empties.length + '):</b> ' + empties.map(bid).join(S.settings.lang === 'ar' ? '، ' : ', ') + '</section>';
    return h;
  }
  function hoBlock(b) {
    var rows = [];
    var L = function (label, val, cls) { rows.push('<div class="ho-row' + (cls ? ' ' + cls : '') + '"><span class="ho-l">' + esc(label) + '</span><span class="ho-v">' + val + '</span></div>'); };
    if (b.diagnosis) L(t('diag'), '<div dir="auto">' + esc(b.diagnosis) + '</div>');
    var flags = [];
    if (b.dnr) flags.push('<b class="txt-dnr">DNR</b>');
    if (b.iso.length) flags.push('🦠 ' + esc(t('isoShort')) + ': ' + b.iso.map(function (x) { return esc(t(x)); }).join(' + '));
    if (b.o2.type) flags.push('O₂: ' + esc(t('o2_' + b.o2.type)) + (b.o2.detail ? ' <bdi dir="ltr">(' + esc(b.o2.detail) + ')</bdi>' : ''));
    if (b.out.to) flags.push('<b class="txt-out">🚶 ' + esc(t('offUnit')) + ': <bdi>' + esc(outName(b)) + '</bdi>' + (b.out.since ? ' ' + esc(t('since')) + ' <bdi dir="ltr">' + esc(b.out.since) + '</bdi>' : '') + '</b>');
    if (b.fall) flags.push('⬇ ' + esc(t('fall')));
    if (b.restraints) flags.push('⛓ ' + esc(t('restraints')));
    if (b.npo) flags.push('🚫 NPO');
    if (b.pi.stage) flags.push(esc(t('pi')) + ': ' + esc(b.pi.stage === 'U' ? t('stage_U') : b.pi.stage === 'DTI' ? 'DTI' : t('stage') + ' ' + b.pi.stage) + (b.pi.site ? ' — <bdi>' + esc(b.pi.site) + '</bdi>' : ''));
    if (flags.length) L(t('flags'), flags.join(' · '));
    var lines = LINES.filter(function (l) { return b.lines[l].on; }).map(function (l) {
      return esc(t(l)) + (b.lines[l].detail ? ' <span class="muted">(<bdi>' + esc(b.lines[l].detail) + '</bdi>)</span>' : '');
    });
    if (lines.length) L(t('lines'), lines.join(' · '));
    if (b.infusions.length) L(t('infusions'), b.infusions.map(function (i) {
      var extra = [i.rate, i.conc].filter(Boolean).map(esc).join(' — ');
      return '<bdi dir="ltr" class="' + (VASO.indexOf(i.name) >= 0 ? 'txt-vaso' : '') + '">' + (VASO.indexOf(i.name) >= 0 ? '⚠️ ' : '💉 ') + esc(i.name) + (extra ? ' [' + extra + ']' : '') + '</bdi>';
    }).join('<br>'));
    var pend = sortedTasks(b).filter(function (x) { return !x.done; });
    if (pend.length) L(t('tasks'), pend.map(function (tk) {
      return (isOverdue(tk) ? '<b class="txt-od">' : '') + '<bdi dir="ltr">' + esc(tk.time || '--:--') + '</bdi> ' + esc(t('task_' + tk.cat)) + ': <bdi>' + esc(tk.text) + '</bdi>' + (isOverdue(tk) ? ' (' + esc(t('overdue')) + ')</b>' : '');
    }).join('<br>'));
    if (b.handover) L(t('notes'), '<div dir="auto" class="ho-notes">' + esc(b.handover) + '</div>');
    return '<section class="panel ho-bed s-' + b.status + '"><div class="ho-title"><a href="#/bed/' + encodeURIComponent(b.id) + '">' + bid(b.id) + '</a>' +
      '<span class="pill p-' + b.status + '">' + esc(t(b.status)) + '</span>' + (b.dnr ? '<span class="pill p-dnr">DNR</span>' : '') +
      (b.nurse ? '<span class="ho-nurse">👤 ' + esc(b.nurse) + '</span>' : '') + '</div>' +
      (rows.length ? rows.join('') : '<p class="muted">' + esc(t('nothingSet')) + '</p>') + '</section>';
  }

  // ----- Bedside (when working as the bedside nurse; personal aid, not the official record) -----
  var QUICK = [
    { x: 'Vitals', h: 1 }, { x: 'Vitals', h: 2 }, { x: 'Vitals', h: 4 }, { x: 'GCS/pupils', h: 1 },
    { x: 'GRBS', h: 4 }, { x: 'GRBS', h: 6 }, { x: 'Turn', h: 2 }, { x: 'Pain', h: 4 }, { x: 'Hourly UO', h: 1 }
  ];
  function emptyBs() { return { mine: [], shift: '', p: {} }; }
  function autoShift() { var m = nowMin(); return m >= 420 && m < 1140 ? 'day' : 'night'; }
  function shiftStart() { return S.bs.shift === 'night' ? 1140 : 420; }
  function relMin(m) { return (m - shiftStart() + 1440) % 1440; }
  function fmtT(m) { m = ((m % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
  function parseT(s) {
    var m = /^\s*(\d{1,2})\s*[:.]?\s*(\d{2})\s*$/.exec(s || '');
    if (!m || +m[1] > 23 || +m[2] > 59) return '';
    return ('0' + m[1]).slice(-2) + ':' + m[2];
  }
  function pb(id) {
    var p = S.bs.p[id] || (S.bs.p[id] = { tasks: [], io: [], lines: [], esc: '', note: '' });
    if (!p.meds) p.meds = [];
    if (!p.labs) { p.labs = []; p.procs = []; p.orders = []; p.care = []; p.labNote = ''; }
    return p;
  }
  // Labs, procedures, doctor orders, care given (bedside, this shift)
  var LABS = ['CBC', 'U&E', 'LFT', 'Coag', 'ABG', 'VBG', 'Lactate', 'CRP', 'Procalcitonin', 'Mg / PO4', 'Ca', 'Troponin', 'Amylase / Lipase', 'TFT',
    'Blood culture', 'Urine culture', 'Sputum culture', 'Wound swab', 'Type & screen', 'Drug level (trough)', 'Urinalysis'];
  var PROCS = ['Foley insertion', 'NGT insertion', 'Cannula', 'Central line', 'Arterial line', 'Blood transfusion', 'Platelets / FFP', 'Dialysis / CRRT',
    'Chest drain', 'Thoracentesis', 'Paracentesis', 'LP', 'Bronchoscopy', 'Endoscopy', 'NIV start', 'Wound dressing (doctor)'];
  var ORDERS = ['Repeat ABG', 'Repeat labs', 'Fluid bolus', 'Increase O₂', 'Wean O₂', 'NPO', 'Start feed', 'Transfuse', 'Consult', 'Strict I/O',
    'Change antibiotic', 'Hold medication', 'New medication', 'Mobilise'];
  var CARE = ['Bed bath', 'Mouth care', 'Eye care', 'Repositioning', 'Pressure area care', 'Suction', 'Chest physio', 'Trach care', 'Catheter care',
    'Wound dressing', 'Line dressing', 'NGT feed / flush', 'Mobilised', 'Family updated', 'Patient education', 'Restraint check'];
  var LAB_ST = ['todo', 'sent', 'back'], LAB_I = { todo: '⏳', sent: '📤', back: '✅' }, PROC_I = { plan: '⏳', done: '✅' };
  function stName(s) { return t({ todo: 'stTodo', sent: 'stSent', back: 'stBack', plan: 'stPlan', done: 'stDone' }[s]); }
  function cycleItem(list, n, states) {
    var x = list.filter(function (y) { return y.n === n; })[0];
    if (!x) { list.push({ n: n, s: states[0], t: hhmm() }); return list; }
    var i = states.indexOf(x.s);
    if (i < states.length - 1) { x.s = states[i + 1]; x.t = hhmm(); return list; }
    return list.filter(function (y) { return y !== x; });
  }
  function cycleChips(id, list, names, act, icons) {
    var extra = list.filter(function (x) { return names.indexOf(x.n) < 0; }).map(function (x) { return x.n; });
    return names.concat(extra).map(function (n) {
      var x = list.filter(function (y) { return y.n === n; })[0];
      return '<button class="fchip cyc' + (x ? ' st-' + x.s : '') + '" data-act="' + act + '" data-bed="' + esc(id) + '" data-v="' + esc(n) + '" dir="ltr">' +
        (x ? icons[x.s] + ' ' : '') + esc(n) + (x ? ' <small>' + esc(stName(x.s)) + ' ' + esc(x.t) + '</small>' : '') + '</button>';
    }).join('');
  }
  function bsSec(icon, title, count, open, inner) {
    return '<details class="bs-sec"' + (open ? ' open' : '') + '><summary><span>' + icon + ' ' + esc(title) + '</span>' + (count ? ' <span class="pill">' + count + '</span>' : '') + '</summary>' + inner + '</details>';
  }
  // Medications: each dose in this shift becomes a task linked by med id
  var ROUTES = ['IV', 'PO', 'NG', 'SC', 'IM', 'Neb', 'PR', 'Topical'];
  var FREQS = [0, 1, 2, 4, 6, 8, 12, 24];
  // Drug classes (names only; no doses are suggested — always follow the order)
  var MED_CATS = [
    { k: 'abx', i: '🦠', en: 'Antibiotics', ar: 'مضادات حيوية', m: ['Vancomycin', 'Piperacillin-Tazobactam', 'Meropenem', 'Imipenem', 'Ceftriaxone', 'Cefazolin', 'Cefepime',
      'Ceftazidime', 'Cefuroxime', 'Metronidazole', 'Ampicillin', 'Amoxicillin-Clavulanate', 'Azithromycin', 'Clarithromycin', 'Ciprofloxacin', 'Levofloxacin',
      'Gentamicin', 'Amikacin', 'Linezolid', 'Clindamycin', 'Colistin', 'Tigecycline', 'Co-trimoxazole', 'Doxycycline'] },
    { k: 'afv', i: '🍄', en: 'Antifungal / antiviral', ar: 'مضادات فطريات وفيروسات', m: ['Fluconazole', 'Caspofungin', 'Micafungin', 'Voriconazole', 'Amphotericin B', 'Acyclovir', 'Oseltamivir'] },
    { k: 'pain', i: '💢', en: 'Analgesics', ar: 'مسكنات ألم', m: ['Paracetamol', 'Morphine', 'Fentanyl', 'Tramadol', 'Pethidine', 'Ketorolac', 'Diclofenac', 'Ibuprofen'] },
    { k: 'sed', i: '😴', en: 'Sedation / psych', ar: 'مهدئات', m: ['Midazolam', 'Propofol', 'Dexmedetomidine', 'Lorazepam', 'Diazepam', 'Haloperidol', 'Quetiapine'] },
    { k: 'coag', i: '🩸', en: 'Anticoagulant / antiplatelet', ar: 'مميعات ومضادات صفائح', m: ['Enoxaparin', 'Heparin', 'Warfarin', 'Aspirin', 'Clopidogrel', 'Tranexamic acid', 'Vitamin K'] },
    { k: 'gi', i: '🫃', en: 'GI / antiemetic', ar: 'جهاز هضمي وضد الترجيع', m: ['Pantoprazole', 'Omeprazole', 'Esomeprazole', 'Ondansetron', 'Metoclopramide', 'Lactulose', 'Senna', 'Octreotide'] },
    { k: 'lyte', i: '🧂', en: 'Electrolytes / fluids', ar: 'أملاح وسوائل', m: ['Potassium chloride', 'Magnesium sulfate', 'Calcium gluconate', 'Sodium bicarbonate', 'Potassium phosphate', 'Albumin', 'Dextrose 50%'] },
    { k: 'cv', i: '❤️', en: 'Cardiac / BP', ar: 'قلب وضغط', m: ['Amiodarone', 'Digoxin', 'Metoprolol', 'Bisoprolol', 'Labetalol', 'Hydralazine', 'Amlodipine', 'Captopril', 'Atorvastatin'] },
    { k: 'diur', i: '💧', en: 'Diuretics', ar: 'مدرات بول', m: ['Furosemide', 'Spironolactone', 'Mannitol', 'Acetazolamide', 'Hydrochlorothiazide'] },
    { k: 'endo', i: '💉', en: 'Insulin / steroids', ar: 'إنسولين وستيرويد', m: ['Insulin', 'Hydrocortisone', 'Dexamethasone', 'Methylprednisolone', 'Prednisolone', 'Levothyroxine'] },
    { k: 'neuro', i: '🧠', en: 'Neuro / anticonvulsant', ar: 'أعصاب وضد التشنج', m: ['Levetiracetam', 'Phenytoin', 'Valproate', 'Nimodipine', 'Carbamazepine'] },
    { k: 'resp', i: '🫁', en: 'Respiratory / nebs', ar: 'تنفس وبخاخات', m: ['Salbutamol', 'Ipratropium', 'Budesonide', 'N-acetylcysteine', 'Hypertonic saline 3%'] },
    { k: 'other', i: '➕', en: 'Other', ar: 'أخرى', m: [] }
  ];
  var STD_MEDS = [];
  MED_CATS.forEach(function (c) { STD_MEDS = STD_MEDS.concat(c.m); });
  function catName(k) { var c = MED_CATS.filter(function (x) { return x.k === k; })[0] || MED_CATS[MED_CATS.length - 1]; return c.i + ' ' + (S.settings.lang === 'en' ? c.en : c.ar); }
  function catOfName(n) {
    var lc = (n || '').toLowerCase(), c = MED_CATS.filter(function (x) { return x.m.some(function (y) { return y.toLowerCase() === lc; }); })[0];
    return c ? c.k : ((S.settings.medCat || {})[n] || '');
  }
  function catMeds(k) {
    var c = MED_CATS.filter(function (x) { return x.k === k; })[0], own = S.settings.medCat || {};
    return (c ? c.m : []).concat(Object.keys(own).filter(function (n) { return own[n] === k && STD_MEDS.indexOf(n) < 0; }).sort());
  }
  function medDl() {
    var own = Object.keys(S.settings.medCat || {}).concat(S.settings.medNames || []);
    var all = STD_MEDS.concat(own.filter(function (n, i) { return STD_MEDS.indexOf(n) < 0 && own.indexOf(n) === i; }));
    return '<datalist id="medDl">' + all.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>';
  }
  function medLabel(m) { return m.name + (m.dose ? ' ' + m.dose : '') + (m.route ? ' ' + m.route : ''); }
  function medShiftTimes(m) {
    var f = timeMin(m.first); if (f === null) return [];
    if (!m.freq) return relMin(f) < 720 ? [m.first] : [];
    var out = [], step = m.freq * 60;
    for (var k = 0; k * step < 1440; k++) { var tm = (f + k * step) % 1440; if (relMin(tm) < 720) out.push(fmtT(tm)); }
    return out;
  }
  function addMedDoses(id, m, skipPast) {
    var p = pb(id), nowRel = relMin(nowMin()), n = 0;
    medShiftTimes(m).forEach(function (tm) {
      if (skipPast && relMin(timeMin(tm)) < nowRel - 15) return;
      if (p.tasks.some(function (x) { return x.med === m.id && x.t === tm; })) return;
      p.tasks.push({ id: uid(), t: tm, x: '💊 ' + medLabel(m), d: '', med: m.id }); n++;
    });
    return n;
  }
  function medOf(id, tk) { return tk.med ? pb(id).meds.filter(function (m) { return m.id === tk.med; })[0] : null; }
  function medHow(id, tk) {
    var m = medOf(id, tk); if (!m) return '';
    var how = [m.dil, m.over].filter(Boolean).join(' · ');
    return (how ? '<span class="med-how-inline" dir="auto">💧 ' + esc(how) + '</span>' : '') + (m.note ? '<span class="med-note-inline" dir="auto">⚠ ' + esc(m.note) + '</span>' : '');
  }
  function nextDose(id, m) {
    var nowRel = relMin(nowMin());
    var t = pb(id).tasks.filter(function (x) { return x.med === m.id && !x.d; }).sort(function (a, c) { return relMin(timeMin(a.t)) - relMin(timeMin(c.t)); })[0];
    return t ? t.t + (relMin(timeMin(t.t)) < nowRel ? ' ⚠' : '') : '';
  }
  var bsTimer = null;
  function saveBs() { clearTimeout(bsTimer); bsTimer = setTimeout(function () { DB.put('kv', clone(S.bs), 'bedside'); }, 300); }
  function myBeds() { return BEDS.filter(function (id) { return S.bs.mine.indexOf(id) >= 0 && occupied(S.beds[id]); }); }
  function sortedBsTasks(id) { return pb(id).tasks.slice().sort(function (a, c) { return relMin(timeMin(a.t)) - relMin(timeMin(c.t)); }); }
  function ioTotals(id) {
    var i = 0, o = 0;
    pb(id).io.forEach(function (e) { if (e.k === 'in') i += +e.ml || 0; else o += +e.ml || 0; });
    return { i: i, o: o, b: i - o };
  }
  function signed(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); }
  function lineDays(dt) {
    var m = /^(\d{1,2})\/(\d{1,2})$/.exec(dt || ''); if (!m) return null;
    var now = new Date(), d = new Date(now.getFullYear(), +m[2] - 1, +m[1]);
    if (d > now) d.setFullYear(d.getFullYear() - 1);
    return Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - d) / 86400000);
  }
  function dueList() {
    var nowRel = relMin(nowMin()), out = [];
    myBeds().forEach(function (id) {
      pb(id).tasks.forEach(function (tk) {
        if (tk.d) return;
        var diff = relMin(timeMin(tk.t)) - nowRel;
        if (diff <= 60) out.push({ id: id, tk: tk, diff: diff });
      });
    });
    return out.sort(function (a, c) { return a.diff - c.diff; });
  }
  function viewBedside() {
    var mine = myBeds(), occ = BEDS.filter(function (id) { return occupied(S.beds[id]); });
    var h = '<section class="panel bs-top"><div class="assign-head"><h2>♥ ' + esc(t('myBeds')) + '</h2>' +
      '<div class="seg"><button class="segb' + (S.bs.shift === 'day' ? ' sel' : '') + '" data-act="bsShift" data-v="day">☀ ' + esc(t('day')) + '</button>' +
      '<button class="segb' + (S.bs.shift === 'night' ? ' sel' : '') + '" data-act="bsShift" data-v="night">☾ ' + esc(t('night')) + '</button></div></div>' +
      '<p class="muted small">' + esc(t('myBedsHint')) + '</p><div class="inf-chips">' +
      (occ.length ? occ.map(function (id) {
        var b = S.beds[id];
        return '<button class="ichip bs-chip s-' + b.status + (S.bs.mine.indexOf(id) >= 0 ? ' on' : '') + '" data-act="bsMine" data-bed="' + esc(id) + '">' + bid(id) +
          (b.diagnosis ? ' <span class="bs-chip-dx">' + esc(b.diagnosis.slice(0, 22)) + '</span>' : '') + '</button>';
      }).join('') : '<p class="muted">' + esc(t('noBeds')) + '</p>') + '</div>' +
      '<div class="bs-actions"><button class="btn" data-act="bsNew">🔄 ' + esc(t('bsNewShift')) + '</button>' +
      '<button class="btn btn-primary" data-act="sbar"' + (mine.length ? '' : ' disabled') + '>📋 ' + esc(t('sbar')) + '</button></div>' +
      '<p class="muted small">ⓘ ' + esc(t('personalAid')) + '</p></section>';
    if (!mine.length) return h + '<p class="muted center">' + esc(t('noMine')) + '</p>';
    var due = dueList(), od = due.filter(function (d) { return d.diff < 0; }).length;
    h += '<section class="panel bs-due"><h2>⏰ ' + esc(t('dueNow')) + (od ? ' <span class="pill p-od">' + esc(t('overdueN', { n: od })) + '</span>' : '') + '</h2>' +
      (due.length ? '<ul class="bs-tasks">' + due.map(function (d) {
        return '<li class="' + (d.diff < 0 ? 'od' : d.diff <= 30 ? 'soon' : '') + '"><button class="tick" data-act="bsTick" data-bed="' + esc(d.id) + '" data-id="' + d.tk.id + '" aria-label="done"></button>' +
          bid(d.id) + ' <b dir="ltr">' + esc(d.tk.t) + '</b> <span class="ttext">' + esc(d.tk.x) + medHow(d.id, d.tk) + '</span></li>';
      }).join('') + '</ul>' : '<p class="muted">' + esc(t('nothingDue')) + '</p>') + '</section>';
    return h + mine.map(bsCard).join('') + medDl();
  }
  function bsCard(id) {
    var b = S.beds[id], p = pb(id), tasks = sortedBsTasks(id), left = tasks.filter(function (x) { return !x.d; }).length;
    var nowRel = relMin(nowMin()), tot = ioTotals(id);
    var h = '<section class="panel bs-card s-' + b.status + '"><div class="bs-head"><div><a class="bs-bid" href="#/bed/' + encodeURIComponent(id) + '">' + bid(id) + '</a>' +
      (b.nurse ? ' <span class="nurse">👤 ' + esc(b.nurse) + '</span>' : '') + '</div><div class="seg">' +
      ['red', 'yellow', 'green'].map(function (s) {
        return '<button class="stb stb-' + s + ' bs-prio' + (b.status === s ? ' sel' : '') + '" data-act="bsPrio" data-bed="' + esc(id) + '" data-v="' + s + '">' + esc(t(s)) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="chips">' + chips(b) + '</div>' +
      (b.diagnosis ? '<div class="dx"><b>' + esc(b.diagnosis) + '</b></div>' : '') +
      (b.handover ? '<details class="bs-plan"><summary>' + esc(t('notes')) + '</summary><div dir="auto" class="ho-notes">' + esc(b.handover) + '</div></details>' : '');
    // Medications, grouped by drug class
    var E = esc(id);
    var medLi = function (m) {
        var nd = nextDose(id, m);
        return '<li><div class="med-main"><b dir="ltr">' + esc(m.name) + '</b> <span dir="ltr">' + esc(m.dose) + '</span> <span class="pill">' + esc(m.route) + '</span> ' +
          '<span class="pill" dir="ltr">' + (m.freq ? 'q' + m.freq + 'h' : esc(t('freqOnce'))) + '</span>' +
          (nd ? ' <span class="muted small">' + esc(t('nextDose')) + ' <b dir="ltr">' + esc(nd) + '</b></span>' : '') +
          '<button class="x-del" data-act="medDel" data-bed="' + E + '" data-id="' + m.id + '" aria-label="' + esc(t('remove')) + '">✕</button></div>' +
          ((m.dil || m.over) ? '<div class="med-how" dir="auto">💧 ' + esc([m.dil, m.over].filter(Boolean).join(' · ')) + '</div>' : '') +
          (m.note ? '<div class="med-note" dir="auto">⚠ ' + esc(m.note) + '</div>' : '') + '</li>';
    };
    h += '<h3>💊 ' + esc(t('meds')) + (p.meds.length ? ' <span class="muted small">· ' + p.meds.length + '</span>' : '') + '</h3>' +
      MED_CATS.map(function (c) {
        var ms = p.meds.filter(function (m) { return (m.cat || catOfName(m.name) || 'other') === c.k; });
        return ms.length ? '<div class="med-cat-h">' + esc(catName(c.k)) + '</div><ul class="bs-meds">' + ms.map(medLi).join('') + '</ul>' : '';
      }).join('') +
      '<details class="med-form"' + (p.meds.length ? '' : ' open') + '><summary>+ ' + esc(t('medAdd')) + '</summary>' +
      '<p class="muted small">' + esc(t('pickCat')) + '</p>' +
      '<div class="inf-chips med-cats">' + MED_CATS.map(function (c) {
        return '<button type="button" class="fchip mc" data-act="medCat" data-bed="' + E + '" data-v="' + c.k + '">' + esc(catName(c.k)) + '</button>';
      }).join('') + '</div>' +
      MED_CATS.map(function (c) {
        var ms = catMeds(c.k);
        return '<div class="inf-chips med-pick" data-bed="' + E + '" data-cat="' + c.k + '" hidden>' + ms.map(function (n) {
          return '<button type="button" class="ichip" data-act="medPick" data-bed="' + E + '" data-cat="' + c.k + '" data-v="' + esc(n) + '" dir="ltr">' + esc(n) + '</button>';
        }).join('') + (c.k === 'other' || !ms.length ? '<span class="muted small">' + esc(t('typeName')) + '</span>' : '') + '</div>';
      }).join('') +
      '<input type="hidden" class="md-cat" data-bed="' + E + '" value="">' +
      '<div class="med-grid">' +
      '<input class="md-name" data-bed="' + E + '" type="text" dir="ltr" maxlength="40" placeholder="' + esc(t('medName')) + '" autocomplete="off" list="medDl">' +
      '<input class="md-dose" data-bed="' + E + '" type="text" dir="ltr" maxlength="25" placeholder="1 g / 40 mg" autocomplete="off">' +
      '<select class="md-route" data-bed="' + E + '">' + ROUTES.map(function (r) { return '<option>' + r + '</option>'; }).join('') + '</select>' +
      '<select class="md-freq" data-bed="' + E + '">' + FREQS.map(function (f) { return '<option value="' + f + '"' + (f === 8 ? ' selected' : '') + '>' + (f ? 'q' + f + 'h' : esc(t('freqOnce'))) + '</option>'; }).join('') + '</select>' +
      '<label class="md-first-l"><span class="muted small">' + esc(t('medFirst')) + '</span><input class="md-first" data-bed="' + E + '" type="text" inputmode="numeric" maxlength="5" placeholder="10:00" dir="ltr"></label>' +
      '<input class="md-dil" data-bed="' + E + '" type="text" dir="auto" maxlength="40" placeholder="' + esc(t('medDil')) + '" autocomplete="off">' +
      '<input class="md-over" data-bed="' + E + '" type="text" dir="auto" maxlength="25" placeholder="' + esc(t('medOver')) + '" autocomplete="off">' +
      '<textarea class="md-note" data-bed="' + E + '" dir="auto" rows="2" maxlength="200" placeholder="' + esc(t('medNote')) + '"></textarea>' +
      '</div><p class="muted small">' + esc(t('medHint')) + '</p>' +
      '<button class="btn btn-primary" data-act="medAdd" data-bed="' + E + '">💊 ' + esc(t('medAdd')) + '</button></details>';
    // Tasks
    h += '<h3>✓ ' + esc(t('bsTasks')) + ' <span class="muted small">· ' + esc(t('nLeft', { n: left })) + '</span></h3>' +
      '<div class="inf-chips bs-quick">' + QUICK.map(function (q, i) {
        return '<button class="fchip" data-act="bsQuick" data-bed="' + esc(id) + '" data-i="' + i + '" dir="ltr">' + esc(q.x) + ' q' + q.h + 'h</button>';
      }).join('') + '</div>' +
      '<div class="task-add bs-add"><input class="bs-tt" data-bed="' + esc(id) + '" type="text" inputmode="numeric" placeholder="10:00" maxlength="5" dir="ltr">' +
      '<input class="bs-tx" data-bed="' + esc(id) + '" type="text" dir="auto" maxlength="60" placeholder="' + esc(t('taskText')) + '" autocomplete="off">' +
      '<button class="btn btn-primary" data-act="bsTaskAdd" data-bed="' + esc(id) + '">+ ' + esc(t('add')) + '</button></div>' +
      (tasks.length ? '<ul class="bs-tasks">' + tasks.map(function (tk) {
        var diff = relMin(timeMin(tk.t)) - nowRel;
        var cls = tk.d ? 'done' : diff < 0 ? 'od' : diff <= 30 ? 'soon' : '';
        return '<li class="' + cls + '"><button class="tick' + (tk.d ? ' on' : '') + '" data-act="bsTick" data-bed="' + esc(id) + '" data-id="' + tk.id + '" aria-label="done">' + (tk.d ? '✓' : '') + '</button>' +
          '<b dir="ltr">' + esc(tk.t) + '</b> <span class="ttext">' + esc(tk.x) + (tk.d ? '' : medHow(id, tk)) + '</span>' +
          (tk.d ? ' <span class="muted small" dir="ltr">(' + esc(tk.d) + ')</span>' : '') +
          '<button class="x-del" data-act="bsTaskDel" data-bed="' + esc(id) + '" data-id="' + tk.id + '" aria-label="' + esc(t('remove')) + '">✕</button></li>';
      }).join('') + '</ul>' : '');
    // Labs
    var labOpen = p.labs.filter(function (x) { return x.s !== 'back'; }).length;
    h += bsSec('🧪', t('labsT'), labOpen || '', p.labs.length > 0 || !!p.labNote,
      '<p class="muted small">' + esc(t('tapCycle')) + '</p><div class="inf-chips">' + cycleChips(id, p.labs, LABS, 'labTap', LAB_I) + '</div>' +
      '<div class="task-add bs-add"><input class="lab-x" data-bed="' + esc(id) + '" type="text" dir="ltr" maxlength="30" placeholder="' + esc(t('other')) + '" autocomplete="off">' +
      '<button class="btn" data-act="labAdd" data-bed="' + esc(id) + '">+ ' + esc(t('add')) + '</button></div>' +
      '<label class="fld"><span>' + esc(t('labNote')) + '</span><textarea dir="auto" rows="2" data-bs="labNote" data-bed="' + esc(id) + '">' + esc(p.labNote) + '</textarea></label>');
    // Procedures & imaging (imaging is shared with the board's pending tests)
    var procOpen = p.procs.filter(function (x) { return x.s === 'plan'; }).length + pendingTests(b).length;
    h += bsSec('🩻', t('procsT'), procOpen || '', p.procs.length > 0 || pendingTests(b).length > 0 || doneTests(b).length > 0,
      '<div class="inf-chips">' + PEND.map(function (n) {
        var x = testTask(b, n), s = x ? (x.done ? 'done' : 'plan') : '';
        return '<button class="fchip cyc' + (s ? ' st-' + s : '') + '" data-act="pendTap" data-bed="' + esc(id) + '" data-v="' + esc(n) + '" dir="ltr">' + (s ? PROC_I[s] + ' ' : '') + esc(n) +
          (s ? ' <small>' + esc(stName(s)) + '</small>' : '') + '</button>';
      }).join('') + '</div>' +
      '<p class="muted small">' + esc(t('tapCycleP')) + '</p><div class="inf-chips">' + cycleChips(id, p.procs, PROCS, 'procTap', PROC_I) + '</div>' +
      '<div class="task-add bs-add"><input class="proc-x" data-bed="' + esc(id) + '" type="text" dir="ltr" maxlength="40" placeholder="' + esc(t('other')) + '" autocomplete="off">' +
      '<button class="btn" data-act="procAdd" data-bed="' + esc(id) + '">+ ' + esc(t('add')) + '</button></div>');
    // Doctor orders
    var ordOpen = p.orders.filter(function (x) { return !x.d; }).length;
    h += bsSec('🩺', t('ordersT'), ordOpen || '', p.orders.length > 0,
      '<div class="inf-chips">' + ORDERS.map(function (n) {
        return '<button class="fchip" data-act="ordQuick" data-bed="' + esc(id) + '" data-v="' + esc(n) + '" dir="ltr">' + esc(n) + '</button>';
      }).join('') + '</div>' +
      '<div class="task-add bs-add"><input class="ord-x" data-bed="' + esc(id) + '" type="text" dir="auto" maxlength="80" placeholder="' + esc(t('orderText')) + '" autocomplete="off">' +
      '<button class="btn btn-primary" data-act="ordAdd" data-bed="' + esc(id) + '">+ ' + esc(t('add')) + '</button></div>' +
      (p.orders.length ? '<ul class="bs-tasks">' + p.orders.map(function (o) {
        return '<li class="' + (o.d ? 'done' : '') + '"><button class="tick' + (o.d ? ' on' : '') + '" data-act="ordTick" data-bed="' + esc(id) + '" data-id="' + o.id + '" aria-label="done">' + (o.d ? '✓' : '') + '</button>' +
          '<b dir="ltr">' + esc(o.t) + '</b> <span class="ttext">' + esc(o.x) + '</span>' + (o.d ? ' <span class="muted small" dir="ltr">(' + esc(o.d) + ')</span>' : '') +
          '<button class="x-del" data-act="ordDel" data-bed="' + esc(id) + '" data-id="' + o.id + '" aria-label="' + esc(t('remove')) + '">✕</button></li>';
      }).join('') + '</ul>' : ''));
    // Care I gave
    h += bsSec('🤲', t('careT'), p.care.length || '', p.care.length > 0,
      '<p class="muted small">' + esc(t('careHint')) + '</p><div class="inf-chips">' + CARE.map(function (n) {
        var c = p.care.filter(function (x) { return x.x === n; }).length;
        return '<button class="fchip' + (c ? ' on' : '') + '" data-act="careLog" data-bed="' + esc(id) + '" data-v="' + esc(n) + '" dir="ltr">' + esc(n) + (c ? ' ×' + c : '') + '</button>';
      }).join('') + '</div>' +
      '<div class="task-add bs-add"><input class="care-x" data-bed="' + esc(id) + '" type="text" dir="auto" maxlength="60" placeholder="' + esc(t('other')) + '" autocomplete="off">' +
      '<button class="btn" data-act="careAdd" data-bed="' + esc(id) + '">+ ' + esc(t('add')) + '</button></div>' +
      (p.care.length ? '<ul class="bs-lines">' + p.care.slice().reverse().map(function (c) {
        return '<li><b dir="ltr">' + esc(c.t) + '</b> <span class="ttext">' + esc(c.x) + '</span>' +
          '<button class="x-del" data-act="careDel" data-bed="' + esc(id) + '" data-id="' + c.id + '" aria-label="' + esc(t('remove')) + '">✕</button></li>';
      }).join('') + '</ul>' : ''));
    // Intake / output
    h += '<h3>💧 ' + esc(t('io')) + '</h3><div class="io-tot"><span>' + esc(t('ioIn')) + ' <b>' + tot.i + '</b> ml</span><span>' + esc(t('ioOut')) + ' <b>' + tot.o + '</b> ml</span>' +
      '<span class="' + (tot.b < 0 ? 'neg' : 'pos') + '">' + esc(t('balance')) + ' <b dir="ltr">' + signed(tot.b) + '</b> ml</span></div>' +
      '<div class="task-add bs-add"><input class="io-ml" data-bed="' + esc(id) + '" type="number" inputmode="numeric" min="0" placeholder="ml">' +
      '<input class="io-x" data-bed="' + esc(id) + '" type="text" dir="auto" maxlength="30" placeholder="' + esc(t('ioWhat')) + '" autocomplete="off">' +
      '<button class="btn" data-act="bsIo" data-bed="' + esc(id) + '" data-v="in">' + esc(t('addIn')) + '</button>' +
      '<button class="btn" data-act="bsIo" data-bed="' + esc(id) + '" data-v="out">' + esc(t('addOut')) + '</button></div>' +
      (p.io.length ? '<details class="io-list"><summary>' + esc(t('ioEntries', { n: p.io.length })) + '</summary><ul>' + p.io.map(function (e) {
        return '<li><b dir="ltr">' + esc(e.t) + '</b> ' + (e.k === 'in' ? '⬇ ' + esc(t('ioIn')) : '⬆ ' + esc(t('ioOut'))) + ' <b dir="ltr">' + esc(e.ml) + ' ml</b> <span class="ttext">' + esc(e.x) + '</span>' +
          '<button class="x-del" data-act="bsIoDel" data-bed="' + esc(id) + '" data-id="' + e.id + '" aria-label="' + esc(t('remove')) + '">✕</button></li>';
      }).join('') + '</ul></details>' : '');
    // Lines and drains
    h += '<h3>🩺 ' + esc(t('bsLines')) + '</h3>' +
      (p.lines.length ? '<ul class="bs-lines">' + p.lines.map(function (l) {
        var dd = lineDays(l.dt);
        return '<li><span class="ttext">' + esc(l.x) + '</span> <span dir="ltr">' + esc(l.dt) + '</span>' + (dd !== null ? ' <span class="pill">' + esc(t('daysN', { n: dd })) + '</span>' : '') +
          '<button class="x-del" data-act="bsLineDel" data-bed="' + esc(id) + '" data-id="' + l.id + '" aria-label="' + esc(t('remove')) + '">✕</button></li>';
      }).join('') + '</ul>' : '') +
      '<div class="task-add bs-add"><input class="ln-x" data-bed="' + esc(id) + '" type="text" dir="auto" maxlength="40" placeholder="' + esc(t('lineName')) + '" autocomplete="off">' +
      '<input class="ln-dt" data-bed="' + esc(id) + '" type="text" inputmode="numeric" maxlength="5" placeholder="' + esc(t('lineDate')) + '" dir="ltr">' +
      '<button class="btn" data-act="bsLineAdd" data-bed="' + esc(id) + '">+ ' + esc(t('add')) + '</button></div>';
    // Escalation + notes
    h += '<div class="two bs-notes"><label class="fld"><span>📞 ' + esc(t('escLbl')) + '</span><textarea dir="auto" rows="2" data-bs="esc" data-bed="' + esc(id) + '">' + esc(p.esc) + '</textarea></label>' +
      '<label class="fld"><span>📝 ' + esc(t('noteLbl')) + '</span><textarea dir="auto" rows="2" data-bs="note" data-bed="' + esc(id) + '">' + esc(p.note) + '</textarea></label></div>';
    return h + '</section>';
  }
  function sbarText() {
    var d = new Date();
    var out = ['HDU · ' + t('sbarTitle') + ' · ' + t(S.bs.shift) + ' · ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(), ''];
    myBeds().forEach(function (id) {
      var b = S.beds[id], p = pb(id), tot = ioTotals(id), A = [], R = [];
      out.push('■ ' + id + ' · ' + t(b.status) + (b.dnr ? ' · DNR' : ''));
      out.push('S: ' + (p.note || '—'));
      out.push('B: ' + (b.diagnosis || '—'));
      A.push('O₂: ' + (b.o2.type ? t('o2_' + b.o2.type) + (b.o2.detail ? ' ' + b.o2.detail : '') : 'RA'));
      if (b.infusions.length) A.push(t('infusions') + ': ' + b.infusions.map(function (i) { return i.name + (i.rate ? ' ' + i.rate : ''); }).join(', '));
      if (p.meds.length) A.push(t('meds') + ': ' + MED_CATS.map(function (c) {
        var ms = p.meds.filter(function (m) { return (m.cat || catOfName(m.name) || 'other') === c.k; });
        return ms.length ? catName(c.k) + ' — ' + ms.map(function (m) {
          return medLabel(m) + ' ' + (m.freq ? 'q' + m.freq + 'h' : t('freqOnce')) + ([m.dil, m.over].filter(Boolean).length ? ' (' + [m.dil, m.over].filter(Boolean).join(', ') + ')' : '') + (m.note ? ' [' + m.note + ']' : '');
        }).join('; ') : '';
      }).filter(Boolean).join(' / '));
      if (b.npo) A.push('NPO');
      if (b.iso.length) A.push(t('isoShort') + ': ' + b.iso.map(function (x) { return t(x); }).join('+'));
      var lb = p.labs.filter(function (x) { return x.s === 'back'; }).map(function (x) { return x.n; });
      if (lb.length || p.labNote) A.push(t('labsBack') + ': ' + lb.join(', ') + (p.labNote ? (lb.length ? ' — ' : '') + p.labNote : ''));
      var pd = p.procs.filter(function (x) { return x.s === 'done'; }).map(function (x) { return x.n + ' ' + x.t; }).concat(doneTests(b));
      if (pd.length) A.push(t('procsDone') + ': ' + pd.join(', '));
      if (p.care.length) {
        var cg = [], cm = {};
        p.care.forEach(function (c) { if (!cm[c.x]) { cm[c.x] = []; cg.push(c.x); } cm[c.x].push(c.t); });
        A.push(t('careGiven') + ': ' + cg.map(function (x) { return x + ' (' + cm[x].join(', ') + ')'; }).join(', '));
      }
      if (p.io.length) A.push('I/O: ' + t('ioIn') + ' ' + tot.i + ' / ' + t('ioOut') + ' ' + tot.o + ' / ' + t('balance') + ' ' + signed(tot.b) + ' ml');
      var ln = p.lines.map(function (l) { var dd = lineDays(l.dt); return l.x + (l.dt ? ' (' + l.dt + (dd !== null ? ', ' + t('daysN', { n: dd }) : '') + ')' : ''); })
        .concat(LINES.filter(function (l) { return b.lines[l].on; }).map(function (l) { return t(l) + (b.lines[l].detail ? ' (' + b.lines[l].detail + ')' : ''); }));
      if (ln.length) A.push(t('bsLines') + ': ' + ln.join(', '));
      out.push('A: ' + A.join(' | '));
      if (p.esc) R.push(t('callIf') + ': ' + p.esc);
      var groups = [], byText = {};
      sortedBsTasks(id).filter(function (x) { return !x.d; }).forEach(function (x) {
        if (!byText[x.x]) { byText[x.x] = []; groups.push(x.x); }
        byText[x.x].push(x.t);
      });
      var nd = groups.map(function (g) {
        var ts = byText[g];
        return ts.length > 2 ? g + ' ×' + ts.length + ' (' + ts[0] + '–' + ts[ts.length - 1] + ')' : ts.map(function (tm) { return tm + ' ' + g; }).join(', ');
      });
      if (nd.length) R.push(t('notDone') + ': ' + nd.join(', '));
      var lp = p.labs.filter(function (x) { return x.s !== 'back'; }).map(function (x) { return x.n + ' (' + stName(x.s) + ')'; });
      if (lp.length) R.push(t('labsPending') + ': ' + lp.join(', '));
      var pp = p.procs.filter(function (x) { return x.s === 'plan'; }).map(function (x) { return x.n; }).concat(pendingTests(b));
      if (pp.length) R.push(t('procsPlan') + ': ' + pp.join(', '));
      var oo = p.orders.filter(function (x) { return !x.d; }).map(function (x) { return x.t + ' ' + x.x; });
      if (oo.length) R.push(t('ordersOpen') + ': ' + oo.join(', '));
      out.push('R: ' + (R.length ? R.join(' | ') : '—'));
      out.push('');
    });
    return out.join('\n');
  }
  // ----- In-app reminders (only while the app is open; no server, no push) -----
  var alerted = {}, audioCtx = null;
  function beep() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      [0, 0.35, 0.7].forEach(function (d) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t0 = audioCtx.currentTime + d;
        o.type = 'sine'; o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
        o.start(t0); o.stop(t0 + 0.3);
      });
    } catch (e) {}
  }
  // iOS only allows sound after a tap: prepare audio on the first touch
  document.addEventListener('pointerdown', function () {
    if (audioCtx) return;
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) {}
  }, true);
  function checkReminders() {
    if (!S.bs || !S.bs.mine.length) return;
    var fresh = dueList().filter(function (d) { return d.diff <= 0 && d.diff >= -30 && !alerted[d.tk.id]; });
    if (!fresh.length) return;
    fresh.forEach(function (d) { alerted[d.tk.id] = 1; });
    var el = $('#remind');
    if (!el) { el = document.createElement('div'); el.id = 'remind'; el.setAttribute('role', 'alert'); document.body.appendChild(el); }
    el.className = S.locked ? 'rm-locked' : '';
    var body = S.locked ? '<div>' + esc(t('remindLocked')) + '</div>' :
      fresh.map(function (d) { return '<div><b>' + bid(d.id) + '</b> <b dir="ltr">' + esc(d.tk.t) + '</b> ' + esc(d.tk.x) + medHow(d.id, d.tk) + '</div>'; }).join('');
    el.innerHTML = '<div class="rm-title">⏰ ' + esc(t('remindTitle')) + '</div>' + body +
      '<div class="rm-btns">' + (S.locked ? '' : '<button class="btn btn-primary" data-act="remindShow">' + esc(t('show')) + '</button>') +
      '<button class="btn" data-act="remindClose">✕</button></div>';
    beep();
  }

  function showSbar() {
    closeModal(false);
    $('#modal-root').innerHTML = '<div class="modal-bg"><div class="modal sbar" role="dialog" aria-modal="true"><h3>📋 ' + esc(t('sbar')) + '</h3>' +
      '<pre id="sbarText" dir="auto">' + esc(sbarText()) + '</pre><div class="modal-btns">' +
      '<button class="btn" data-m="0">' + esc(t('close')) + '</button>' +
      '<button class="btn" data-act="sbarPrint">🖨 ' + esc(t('print')) + '</button>' +
      '<button class="btn btn-primary" data-act="sbarCopy">⧉ ' + esc(t('copy')) + '</button></div></div></div>';
  }

  // ----- Settings -----
  function viewSettings() {
    var custom = (S.settings.customInfusions || []);
    var persistTxt = S.persisted === true ? '✅ ' + t('persistOk') : S.persisted === false ? '⚠️ ' + t('persistNo') : '';
    return '<section class="panel"><h2>' + esc(t('lang')) + '</h2><div class="seg big">' +
      '<button class="segb' + (S.settings.lang === 'ar' ? ' sel' : '') + '" data-act="setLang" data-v="ar">عربي</button>' +
      '<button class="segb' + (S.settings.lang === 'en' ? ' sel' : '') + '" data-act="setLang" data-v="en">English</button></div></section>' +
      '<section class="panel"><h2>🔒 PIN</h2><button class="btn" data-act="changePin">' + esc(t('changePin')) + '</button>' +
      '<h3>' + esc(t('autoLock')) + '</h3><div class="seg">' + [1, 2, 5, 10, 15].map(function (m) {
        return '<button class="segb' + (S.settings.autoLockMin === m ? ' sel' : '') + '" data-act="autoLock" data-v="' + m + '">' + m + '</button>';
      }).join('') + '</div></section>' +
      '<section class="panel"><h2>💉 ' + esc(t('customInf')) + '</h2>' +
      (custom.length ? '<div class="inf-chips">' + custom.map(function (n) {
        return '<span class="ichip on" dir="ltr">' + esc(n) + ' <button class="x" data-act="delCustom" data-v="' + esc(n) + '" aria-label="' + esc(t('remove')) + '">✕</button></span>';
      }).join('') + '</div>' : '<p class="muted">' + esc(t('noCustom')) + '</p>') + '</section>' +
      '<section class="panel"><h2>🔄 ' + esc(t('newShift')) + '</h2><p class="muted">' + esc(t('newShiftMsg')) + '</p>' +
      '<button class="btn" data-act="newShift">' + esc(t('newShift')) + '</button></section>' +
      '<section class="panel"><h2>' + esc(t('privacy')) + '</h2><p>🔒 ' + esc(t('privacyNote')) + '</p><p class="muted">' + esc(t('about')) + '</p>' +
      (persistTxt ? '<p class="small">' + esc(t('storage')) + ': ' + esc(persistTxt) + '</p>' : '') + '</section>' +
      '<section class="panel"><h2>📥 ' + esc(t('importTitle')) + '</h2><p class="muted">' + esc(t('importHint')) + '</p>' +
      '<label class="btn btn-primary import-file">📂 ' + esc(t('importFile')) + '<input type="file" id="importFile" accept=".json,application/json,text/plain"></label>' +
      '<textarea id="importText" class="import-text" dir="ltr" rows="3" placeholder="' + esc(t('importPh')) + '"></textarea>' +
      '<button class="btn" data-act="importPaste">' + esc(t('importPaste')) + '</button></section>' +
      '<section class="panel danger-zone"><button class="btn btn-danger" data-act="eraseAll">⚠️ ' + esc(t('eraseAll')) + '</button></section>' +
      '<p class="muted small center">HDU Board v1.7 · offline · no server</p>';
  }

  // ---------- Actions ----------
  function curBed() { return S.route.view === 'bed' ? S.beds[S.route.bed] : null; }

  function clearBed(id) {
    return modal({ title: esc(t('clearBedQ', { bed: '§' })).replace('§', bid(id)), msg: t('clearBedMsg'), ok: t('clearConfirm'), danger: true }).then(function (ok) {
      if (!ok) return false;
      var nurse = S.beds[id].nurse; // shift assignment, not patient data
      var prevBed = clone(S.beds[id]), prevBs = S.bs.p[id] ? clone(S.bs.p[id]) : null, wasMine = S.bs.mine.indexOf(id) >= 0;
      S.beds[id] = emptyBed(id);
      S.beds[id].nurse = nurse;
      delete S.bs.p[id]; S.bs.mine = S.bs.mine.filter(function (x) { return x !== id; }); saveBs();
      touch(id);
      return flush().then(function () {
        render();
        toastUndo(t('cleared') + ' — ' + id, function () {
          S.beds[id] = prevBed; touch(id);
          if (prevBs) S.bs.p[id] = prevBs;
          if (wasMine && S.bs.mine.indexOf(id) < 0) S.bs.mine.push(id);
          saveBs(); flush().then(render);
        });
        return true;
      });
    });
  }
  function newShift() {
    modal({ title: esc(t('newShiftQ')), msg: t('newShiftMsg'), ok: t('newShiftOk') }).then(function (ok) {
      if (!ok) return;
      BEDS.forEach(function (id) {
        var b = S.beds[id];
        b.tasks = b.tasks.filter(function (x) { return !x.done; });
        b.round = {};
        touch(id);
      });
      S.roundBed = null;
      var anyNurse = BEDS.some(function (id) { return S.beds[id].nurse; });
      (anyNurse ? modal({ title: esc(t('keepAssignQ')), msg: t('keepAssignMsg'), ok: t('clearBtn'), cancel: t('keep'), danger: true }) : Promise.resolve(false))
        .then(function (clear) {
          if (clear) clearAssignments();
          return flush();
        }).then(function () { toast(t('shiftDone')); render(); });
    });
  }

  var ACTIONS = {
    pin: function (el) { pinKey(el.dataset.v); },
    pinCancel: function () { S.changingPin = false; S.lockMode = 'enter'; S.pinBuf = ''; S.pinMsg = ''; S.locked = false; render(); },
    forgot: function () {
      modal({ title: esc(t('forgot')), msg: t('forgotMsg'), ok: t('eraseAll'), danger: true }).then(function (ok) {
        if (!ok) return;
        return modal({ title: esc(t('eraseAll')), msg: t('eraseAllMsg'), ok: t('eraseAll'), danger: true }).then(function (ok2) { if (ok2) eraseAll(); });
      });
    },
    lang: function () { S.settings.lang = S.settings.lang === 'ar' ? 'en' : 'ar'; saveSettings(); S.lastRenderKey = ''; render(); },
    setLang: function (el) { S.settings.lang = el.dataset.v; saveSettings(); render(); },
    lock: function () { lock(); },
    filter: function (el) {
      var k = el.dataset.kind || null, v = el.dataset.v || null;
      if (!k || isFilter(k, v)) S.filter = { kind: null, v: null }; else S.filter = { kind: k, v: v };
      render();
    },
    open: function (el) { go('#/bed/' + encodeURIComponent(el.dataset.bed)); },
    status: function (el) {
      var b = curBed(), v = el.dataset.v;
      if (v === 'empty' && b.status !== 'empty' || v === 'empty' && hasAnyData(b)) { clearBed(b.id); return; }
      b.status = v; touch(b.id); render();
    },
    set: function (el) {
      var b = curBed(); if (!b) return;
      var v = el.dataset.v;
      if (el.dataset.type === 'bool') v = v === 'true';
      setPath(b, el.dataset.f, v);
      if (el.dataset.f === 'o2.type' && !v) b.o2.detail = '';
      if (el.dataset.f === 'pi.stage' && !v) b.pi.site = '';
      touch(b.id); render();
    },
    toggle: function (el) {
      var b = curBed(); if (!b) return;
      setPath(b, el.dataset.f, !getPath(b, el.dataset.f));
      touch(b.id); render();
    },
    iso: function (el) {
      var b = curBed(), v = el.dataset.v;
      if (v === 'none') b.iso = [];
      else if (b.iso.indexOf(v) >= 0) b.iso = b.iso.filter(function (x) { return x !== v; });
      else b.iso = b.iso.concat([v]);
      touch(b.id); render();
    },
    inf: function (el) {
      var b = curBed(), n = el.dataset.v;
      var i = b.infusions.map(function (x) { return x.name; }).indexOf(n);
      if (i >= 0) b.infusions.splice(i, 1); else b.infusions.push({ name: n, rate: '', conc: '' });
      touch(b.id); render();
    },
    infDel: function (el) { var b = curBed(); b.infusions.splice(+el.dataset.i, 1); touch(b.id); render(); },
    infOther: function () {
      var b = curBed(), inp = $('#otherInf'), n = (inp.value || '').trim().replace(/\s+/g, ' ');
      if (!n) { inp.focus(); return; }
      var existing = infList().filter(function (x) { return x.toLowerCase() === n.toLowerCase(); })[0];
      if (existing) n = existing;
      else { S.settings.customInfusions = (S.settings.customInfusions || []).concat([n]); saveSettings(); }
      if (!b.infusions.some(function (x) { return x.name === n; })) b.infusions.push({ name: n, rate: '', conc: '' });
      touch(b.id); render();
    },
    delCustom: function (el) {
      S.settings.customInfusions = S.settings.customInfusions.filter(function (x) { return x !== el.dataset.v; });
      saveSettings(); render();
    },
    taskAdd: function () {
      var b = curBed(), text = $('#tText').value.trim();
      if (!text) { $('#tText').focus(); return; }
      b.tasks.push({ id: uid(), cat: $('#tCat').value, text: text, time: $('#tTime').value || '', done: false });
      var cat = $('#tCat').value;
      touch(b.id); render();
      $('#tCat').value = cat;
      var tt = $('#tText'); if (tt) tt.focus();
    },
    taskDone: function (el) {
      var b = S.beds[el.dataset.bed]; if (!b) return;
      var tk = b.tasks.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!tk) return;
      tk.done = !tk.done; touch(b.id); render();
    },
    taskDel: function (el) { var b = curBed(); b.tasks = b.tasks.filter(function (x) { return x.id !== el.dataset.id; }); touch(b.id); render(); },
    clearBed: function (el) { clearBed(el.dataset.bed); },
    newShift: newShift,
    outSet: function (el) {
      var b = curBed(); if (!b) return;
      if (b.out.to === el.dataset.v) return;
      b.out = { to: el.dataset.v, since: b.out.to ? b.out.since : hhmm(), detail: el.dataset.v === 'other' ? b.out.detail : '' };
      touch(b.id); render();
      if (el.dataset.v === 'other') { var d = $('[data-f="out.detail"]'); if (d) d.focus(); }
    },
    labTap: function (el) { var p = pb(el.dataset.bed); p.labs = cycleItem(p.labs, el.dataset.v, LAB_ST); saveBs(); render(); },
    procTap: function (el) { var p = pb(el.dataset.bed); p.procs = cycleItem(p.procs, el.dataset.v, ['plan', 'done']); saveBs(); render(); },
    labAdd: function (el) {
      var id = el.dataset.bed, x = $('.lab-x[data-bed="' + id + '"]'), n = x.value.trim().slice(0, 30); if (!n) { x.focus(); return; }
      var p = pb(id); if (!p.labs.some(function (y) { return y.n === n; })) p.labs.push({ n: n, s: 'todo', t: hhmm() }); saveBs(); render();
    },
    procAdd: function (el) {
      var id = el.dataset.bed, x = $('.proc-x[data-bed="' + id + '"]'), n = x.value.trim().slice(0, 40); if (!n) { x.focus(); return; }
      var p = pb(id); if (!p.procs.some(function (y) { return y.n === n; })) p.procs.push({ n: n, s: 'plan', t: hhmm() }); saveBs(); render();
    },
    ordQuick: function (el) {
      var id = el.dataset.bed, x = $('.ord-x[data-bed="' + id + '"]');
      x.value = el.dataset.v + (x.value.trim() ? '' : ': '); x.focus();
    },
    ordAdd: function (el) {
      var id = el.dataset.bed, x = $('.ord-x[data-bed="' + id + '"]'), v = x.value.trim().replace(/:\s*$/, '').slice(0, 80); if (!v) { x.focus(); return; }
      pb(id).orders.push({ id: uid(), t: hhmm(), x: v, d: '' }); saveBs(); render();
    },
    ordTick: function (el) { var o = pb(el.dataset.bed).orders.filter(function (y) { return y.id === el.dataset.id; })[0]; if (o) { o.d = o.d ? '' : hhmm(); saveBs(); render(); } },
    ordDel: function (el) { var p = pb(el.dataset.bed); p.orders = p.orders.filter(function (y) { return y.id !== el.dataset.id; }); saveBs(); render(); },
    careLog: function (el) { pb(el.dataset.bed).care.push({ id: uid(), t: hhmm(), x: el.dataset.v }); saveBs(); render(); toast('✓ ' + el.dataset.v + ' · ' + hhmm()); },
    careAdd: function (el) {
      var id = el.dataset.bed, x = $('.care-x[data-bed="' + id + '"]'), v = x.value.trim().slice(0, 60); if (!v) { x.focus(); return; }
      pb(id).care.push({ id: uid(), t: hhmm(), x: v }); saveBs(); render();
    },
    careDel: function (el) { var p = pb(el.dataset.bed); p.care = p.care.filter(function (y) { return y.id !== el.dataset.id; }); saveBs(); render(); },
    pendTap: function (el) {
      var b = el.dataset.bed ? S.beds[el.dataset.bed] : curBed(); if (!b) return;
      var n = el.dataset.v, x = testTask(b, n);
      if (!x) b.tasks.push({ id: uid(), cat: n === 'ECG' ? 'other' : 'img', text: n, time: '', done: false });
      else if (!x.done) x.done = true;
      else b.tasks = b.tasks.filter(function (y) { return y !== x; });
      touch(b.id); render();
    },
    undo: function () { var f = undoFn; undoFn = null; var el = $('#toast'); if (el) el.className = ''; if (f) { f(); toast(t('undone')); } },
    bsShift: function (el) { S.bs.shift = el.dataset.v; saveBs(); render(); },
    bsMine: function (el) {
      var id = el.dataset.bed;
      S.bs.mine = S.bs.mine.indexOf(id) >= 0 ? S.bs.mine.filter(function (x) { return x !== id; }) : S.bs.mine.concat([id]);
      saveBs(); render();
    },
    bsPrio: function (el) {
      var b = S.beds[el.dataset.bed]; if (!b || b.status === el.dataset.v) return;
      b.status = el.dataset.v; touch(b.id); render();
    },
    bsQuick: function (el) {
      var id = el.dataset.bed, q = QUICK[+el.dataset.i], p = pb(id), start = shiftStart(), nowRel = relMin(nowMin()), added = 0;
      var label = q.x + ' q' + q.h + 'h';
      for (var k = 0; k * q.h * 60 < 720; k++) {
        var rel = k * q.h * 60, tm = fmtT(start + rel);
        if (rel < nowRel - 15) continue;
        if (p.tasks.some(function (x) { return x.t === tm && x.x === label; })) continue;
        p.tasks.push({ id: uid(), t: tm, x: label, d: '' }); added++;
      }
      saveBs(); render(); toast('+' + added + ' · ' + label);
    },
    bsTaskAdd: function (el) {
      var id = el.dataset.bed, tt = $('.bs-tt[data-bed="' + id + '"]'), tx = $('.bs-tx[data-bed="' + id + '"]');
      var tm = parseT(tt.value), x = tx.value.trim();
      if (!tm) { toast(t('badTime')); tt.focus(); return; }
      if (!x) { tx.focus(); return; }
      pb(id).tasks.push({ id: uid(), t: tm, x: x, d: '' }); saveBs(); render();
      var nt = $('.bs-tt[data-bed="' + id + '"]'); if (nt) nt.focus();
    },
    bsTick: function (el) {
      var tk = pb(el.dataset.bed).tasks.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!tk) return;
      tk.d = tk.d ? '' : hhmm(); saveBs(); render();
    },
    bsTaskDel: function (el) { var p = pb(el.dataset.bed); p.tasks = p.tasks.filter(function (x) { return x.id !== el.dataset.id; }); saveBs(); render(); },
    bsIo: function (el) {
      var id = el.dataset.bed, mlEl = $('.io-ml[data-bed="' + id + '"]'), xEl = $('.io-x[data-bed="' + id + '"]');
      var ml = Math.round(+mlEl.value);
      if (!(ml > 0)) { mlEl.focus(); return; }
      pb(id).io.push({ id: uid(), t: hhmm(), k: el.dataset.v, ml: ml, x: xEl.value.trim().slice(0, 30) }); saveBs(); render();
    },
    bsIoDel: function (el) { var p = pb(el.dataset.bed); p.io = p.io.filter(function (x) { return x.id !== el.dataset.id; }); saveBs(); render(); },
    bsLineAdd: function (el) {
      var id = el.dataset.bed, xEl = $('.ln-x[data-bed="' + id + '"]'), dEl = $('.ln-dt[data-bed="' + id + '"]');
      var x = xEl.value.trim(), m = /^(\d{1,2})[\/.\-](\d{1,2})$/.exec(dEl.value.trim());
      if (!x) { xEl.focus(); return; }
      var dt = m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12 ? ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) : '';
      if (dEl.value.trim() && !dt) { dEl.focus(); return; }
      pb(id).lines.push({ id: uid(), x: x.slice(0, 40), dt: dt }); saveBs(); render();
    },
    bsLineDel: function (el) { var p = pb(el.dataset.bed); p.lines = p.lines.filter(function (x) { return x.id !== el.dataset.id; }); saveBs(); render(); },
    bsNew: function () {
      modal({ title: esc(t('bsNewQ')), msg: t('bsNewMsg'), ok: t('bsNewShift') }).then(function (ok) {
        if (!ok) return;
        var prev = clone(S.bs);
        myBeds().forEach(function (id) {
          var p = pb(id); p.tasks = []; p.io = []; p.note = ''; p.care = []; p.labNote = '';
          // still-open labs, planned procedures and unfinished orders carry over
          p.labs = p.labs.filter(function (x) { return x.s !== 'back'; });
          p.procs = p.procs.filter(function (x) { return x.s !== 'done'; });
          p.orders = p.orders.filter(function (x) { return !x.d; });
        });
        S.bs.shift = autoShift();
        myBeds().forEach(function (id) { pb(id).meds.forEach(function (m) { if (m.freq) addMedDoses(id, m, false); }); });
        alerted = {}; saveBs(); render();
        toastUndo(t('bsNewDone'), function () { S.bs = prev; saveBs(); render(); });
      });
    },
    medAdd: function (el) {
      var id = el.dataset.bed, q = function (c) { return $('.' + c + '[data-bed="' + id + '"]'); };
      var name = q('md-name').value.trim(), first = parseT(q('md-first').value);
      if (!name) { q('md-name').focus(); return; }
      if (!first) { toast(t('badTime')); q('md-first').focus(); return; }
      var m = { id: uid(), name: name.slice(0, 40), dose: q('md-dose').value.trim().slice(0, 25), route: q('md-route').value, freq: +q('md-freq').value,
        first: first, dil: q('md-dil').value.trim().slice(0, 40), over: q('md-over').value.trim().slice(0, 25), note: q('md-note').value.trim().slice(0, 200) };
      var known = MED_CATS.some(function (c) { return c.m.some(function (y) { return y.toLowerCase() === m.name.toLowerCase(); }); });
      m.cat = known ? catOfName(m.name) : (q('md-cat').value || catOfName(m.name) || 'other');
      pb(id).meds.push(m);
      var n = addMedDoses(id, m, true);
      if (!known) {
        // remember your own medication names under the class you chose (names only)
        var mc = S.settings.medCat || {}; mc[m.name] = m.cat;
        var keys = Object.keys(mc); if (keys.length > 80) delete mc[keys[0]];
        S.settings.medCat = mc; saveSettings();
      }
      saveBs(); render(); toast('💊 ' + m.name + ' · +' + n);
    },
    medCat: function (el) {
      var id = el.dataset.bed, k = el.dataset.v, card = el.closest('.med-form');
      card.querySelectorAll('.mc').forEach(function (b) { b.classList.toggle('on', b === el); });
      card.querySelectorAll('.med-pick').forEach(function (d) { d.hidden = d.dataset.cat !== k; });
      card.querySelector('.md-cat').value = k;
      if (k === 'other') card.querySelector('.md-name').focus();
    },
    medPick: function (el) {
      var card = el.closest('.med-form');
      card.querySelectorAll('.med-pick .ichip').forEach(function (b) { b.classList.toggle('on', b === el); });
      card.querySelector('.md-name').value = el.dataset.v;
      card.querySelector('.md-cat').value = el.dataset.cat;
      var d = card.querySelector('.md-dose'); if (d) d.focus();
    },
    medDel: function (el) {
      var id = el.dataset.bed, p = pb(id), mid = el.dataset.id;
      var m = p.meds.filter(function (x) { return x.id === mid; })[0]; if (!m) return;
      modal({ title: esc(t('remove')) + ' — ' + esc(m.name) + '?', msg: '', ok: t('remove'), danger: true }).then(function (ok) {
        if (!ok) return;
        var prev = clone(p);
        p.meds = p.meds.filter(function (x) { return x.id !== mid; });
        p.tasks = p.tasks.filter(function (x) { return x.med !== mid || x.d; });
        saveBs(); render();
        toastUndo(t('remove') + ' — ' + m.name, function () { S.bs.p[id] = prev; saveBs(); render(); });
      });
    },
    remindShow: function () { var el = $('#remind'); if (el) el.remove(); if (location.hash !== '#/bedside') location.hash = '#/bedside'; },
    remindClose: function () { var el = $('#remind'); if (el) el.remove(); },
    sbar: function () { if (myBeds().length) showSbar(); },
    sbarCopy: function () {
      var txt = sbarText();
      var fallback = function () {
        var pre = $('#sbarText'); if (!pre) return;
        var r = document.createRange(); r.selectNodeContents(pre); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        try { document.execCommand('copy'); toast(t('copied')); } catch (e) {}
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast(t('copied')); }, fallback);
      else fallback();
    },
    sbarPrint: function () {
      document.body.classList.add('printing-sbar');
      var done = function () { document.body.classList.remove('printing-sbar'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      window.print();
      setTimeout(done, 1500);
    },
    staffPreg: function (el) {
      var info = S.settings.staffInfo = S.settings.staffInfo || {}, n = el.dataset.v;
      info[n] = Object.assign({}, info[n], { preg: !isPreg(n) });
      S.proposal = null; saveSettings(); render();
    },
    dutyToggle: function (el) {
      var d = onDuty(), n = el.dataset.v;
      S.settings.onDuty = d.indexOf(n) >= 0 ? d.filter(function (x) { return x !== n; }) : d.concat([n]);
      S.proposal = null; saveSettings(); render();
    },
    autoSuggest: function () {
      var duty = staffList().filter(function (n) { return onDuty().indexOf(n) >= 0; });
      if (!duty.length) { toast(t('noDuty')); return; }
      if (!BEDS.some(function (id) { return occupied(S.beds[id]); })) { toast(t('noBeds')); return; }
      var r = autoAssign(duty); r.nurses = duty; S.proposal = r; render();
      var pe = $('.proposal'); if (pe && pe.scrollIntoView) pe.scrollIntoView({ block: 'nearest' });
    },
    autoApply: function () {
      var p = S.proposal; if (!p) return;
      modal({ title: esc(t('applyQ')), msg: t('applyMsg'), ok: t('applyAssign') }).then(function (ok) {
        if (!ok) return;
        BEDS.forEach(function (id) {
          var b = S.beds[id];
          if (!occupied(b)) return;
          var n = p.map[id] || '';
          if (b.nurse !== n) { b.nurse = n; touch(id); }
        });
        S.proposal = null;
        flush().then(function () { toast(t('applied')); render(); });
      });
    },
    importPaste: function () { var ta = $('#importText'); if (ta && ta.value.trim()) importData(ta.value); else if (ta) ta.focus(); },
    outBack: function () {
      var b = curBed(); if (!b) return;
      b.out = { to: '', since: '', detail: '' };
      touch(b.id); render(); toast('✓ ' + t('returned') + ' — ' + b.id);
    },
    reloadApp: function () { flush().then(function () { location.reload(); }, function () { location.reload(); }); },
    staffAdd: function () {
      var inp = $('#staffName'), n = (inp && inp.value || '').trim().replace(/\s+/g, ' ');
      if (!n) { if (inp) inp.focus(); return; }
      var staff = staffList();
      if (!staff.some(function (x) { return x.toLowerCase() === n.toLowerCase(); })) {
        S.settings.staff = staff.concat([n]); saveSettings();
      }
      render();
      var ni = $('#staffName'); if (ni) ni.focus();
    },
    staffDel: function (el) {
      S.settings.staff = staffList().filter(function (x) { return x !== el.dataset.v; });
      if (S.assignNurse === el.dataset.v) S.assignNurse = null;
      saveSettings(); render();
    },
    staffEdit: function () { S.staffEdit = !S.staffEdit; render(); },
    staffPick: function (el) {
      var v = el.dataset.v || '\u0000';
      S.assignNurse = S.assignNurse === v ? null : v; render();
    },
    assignBed: function (el) {
      var b = S.beds[el.dataset.bed]; if (!b) return;
      if (!S.assignNurse) { toast(t('pickFirst')); return; }
      var n = S.assignNurse === '\u0000' ? '' : S.assignNurse;
      b.nurse = b.nurse === n ? '' : n;
      touch(b.id); render();
    },
    clearAssign: function () {
      modal({ title: esc(t('clearAssignQ')), ok: t('clearBtn'), danger: true }).then(function (ok) {
        if (!ok) return;
        clearAssignments();
        flush().then(function () { toast(t('assignCleared')); render(); });
      });
    },
    roundGo: function (el) { S.roundBed = el.dataset.bed; render(); },
    roundTick: function (el) { var b = S.beds[S.roundBed]; b.round[el.dataset.k] = !b.round[el.dataset.k]; touch(b.id); render(); },
    roundNext: function () {
      var list = roundBeds(), i = list.indexOf(S.roundBed);
      for (var k = 1; k <= list.length; k++) {
        var id = list[(i + k) % list.length];
        if (roundLeft(id) > 0) { S.roundBed = id; render(); return; }
      }
      S.roundBed = list[(i + 1) % list.length]; render();
    },
    uiToggle: function (el) { S[el.dataset.k] = !S[el.dataset.k]; S.roundBed = null; render(); },
    print: function () { window.print(); },
    changePin: function () { flush(); S.locked = true; S.changingPin = true; S.lockMode = 'enter'; S.pinBuf = ''; S.pinMsg = ''; render(); },
    autoLock: function (el) { S.settings.autoLockMin = +el.dataset.v; saveSettings(); render(); },
    eraseAll: function () {
      modal({ title: esc(t('eraseAll')), msg: t('eraseAllMsg'), ok: t('eraseAll'), danger: true }).then(function (ok) { if (ok) eraseAll(); });
    }
  };

  function eraseAll() {
    DB.clearAll().then(function () {
      var lang = S.settings.lang;
      S.settings = { lang: lang, pinHash: null, salt: null, customInfusions: [], staff: [], autoLockMin: 5, failCount: 0, waitUntil: 0 };
      BEDS.forEach(function (id) { S.beds[id] = emptyBed(id); });
      saveSettings();
      S.bs = emptyBs(); S.bs.shift = autoShift();
      S.locked = true; S.lockMode = 'set1'; S.pinBuf = ''; S.pinMsg = '';
      location.hash = '#/';
      render();
    });
  }

  // ---------- Events ----------
  document.addEventListener('click', function (e) {
    var m = e.target.closest('[data-m]');
    if (m) { closeModal(m.dataset.m === '1'); return; }
    if (e.target.classList && e.target.classList.contains('modal-bg')) { closeModal(false); return; }
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var fn = ACTIONS[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el); }
  });
  // ---------- Import (prepared bed data; only known clinical fields are kept, never names) ----------
  function str(v, max) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; }
  function sanitizeBed(id, src) {
    var b = emptyBed(id), cur = S.beds[id];
    if (STATUSES.indexOf(src.status) >= 0) b.status = src.status;
    b.diagnosis = str(src.diagnosis, 80);
    b.dnr = src.dnr === true;
    b.iso = (Array.isArray(src.iso) ? src.iso : []).filter(function (x) { return ISO.indexOf(x) >= 0; });
    var o2 = src.o2 || {};
    if (O2.indexOf(o2.type) >= 0) b.o2 = { type: o2.type, detail: str(o2.detail, 30) };
    LINES.forEach(function (l) {
      var x = (src.lines || {})[l];
      if (x && x.on === true) b.lines[l] = { on: true, detail: str(x.detail, 40) };
    });
    b.fall = src.fall === true; b.restraints = src.restraints === true; b.npo = src.npo === true;
    var pi = src.pi || {};
    if (PI_STAGES.indexOf(pi.stage) >= 0) b.pi = { stage: pi.stage, site: str(pi.site, 40) };
    b.infusions = (Array.isArray(src.infusions) ? src.infusions : []).map(function (i) {
      return typeof i === 'string' ? { name: str(i, 40), rate: '', conc: '' } : { name: str(i && i.name, 40), rate: str(i && i.rate, 30), conc: str(i && i.conc, 30) };
    }).filter(function (i) { return i.name; });
    b.tasks = (Array.isArray(src.tasks) ? src.tasks : []).map(function (x) {
      return { id: uid(), cat: TASK_CATS.indexOf(x && x.cat) >= 0 ? x.cat : 'other', text: str(x && x.text, 80),
        time: /^\d{2}:\d{2}$/.test(x && x.time) ? x.time : '', done: false };
    }).filter(function (x) { return x.text; });
    b.handover = str(src.handover, 1000);
    b.nurse = cur ? cur.nurse : ''; // keep this shift's assignment
    if (b.status === 'empty' && hasAnyData(b)) b.status = 'yellow';
    return b;
  }
  function importData(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { toast(t('importBad')); return; }
    var list = Array.isArray(data) ? data : data && Array.isArray(data.beds) ? data.beds : null;
    if (!list) { toast(t('importBad')); return; }
    var beds = list.filter(function (x) { return x && BEDS.indexOf(String(x.id)) >= 0; });
    if (!beds.length) { toast(t('importBad')); return; }
    modal({ title: esc(t('importQ', { n: beds.length })), msg: t('importMsg'), ok: t('importOk') }).then(function (ok) {
      if (!ok) return;
      var custom = S.settings.customInfusions || [];
      beds.forEach(function (x) {
        var b = sanitizeBed(String(x.id), x);
        b.infusions.forEach(function (i) {
          if (infList().indexOf(i.name) < 0 && custom.indexOf(i.name) < 0) custom.push(i.name);
        });
        S.beds[b.id] = b; touch(b.id);
      });
      S.settings.customInfusions = custom; saveSettings();
      flush().then(function () { toast(t('importDone', { n: beds.length })); go('#/'); });
    });
  }
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'importFile' || !e.target.files || !e.target.files[0]) return;
    var r = new FileReader();
    r.onload = function () { importData(String(r.result)); };
    r.readAsText(e.target.files[0]);
    e.target.value = '';
  });

  document.addEventListener('input', function (e) {
    if (e.target.dataset && e.target.dataset.bs && e.target.dataset.bed) {
      pb(e.target.dataset.bed)[e.target.dataset.bs] = e.target.value.slice(0, 1000); saveBs(); return;
    }
    var el = e.target, b = curBed();
    if (!b || !el.dataset || !el.dataset.f) return;
    setPath(b, el.dataset.f, el.value);
    touch(b.id);
  });
  document.addEventListener('keydown', function (e) {
    S.lastActivity = Date.now();
    if (S.locked) {
      if (/^[0-9]$/.test(e.key)) pinKey(e.key);
      else if (e.key === 'Backspace') pinKey('del');
      return;
    }
    if (e.key === 'Escape' && modalResolve) closeModal(false);
    if (e.key === 'Enter') {
      if (e.target.id === 'tText') { e.preventDefault(); ACTIONS.taskAdd(); }
      if (e.target.id === 'otherInf') { e.preventDefault(); ACTIONS.infOther(); }
      if (e.target.id === 'staffName') { e.preventDefault(); ACTIONS.staffAdd(); }
      var cl = e.target.classList;
      if (cl && (cl.contains('bs-tt') || cl.contains('bs-tx'))) { e.preventDefault(); ACTIONS.bsTaskAdd(e.target); }
      if (cl && cl.contains('ln-dt')) { e.preventDefault(); ACTIONS.bsLineAdd(e.target); }
      var enterMap = { 'lab-x': 'labAdd', 'proc-x': 'procAdd', 'ord-x': 'ordAdd', 'care-x': 'careAdd' };
      Object.keys(enterMap).forEach(function (c) { if (cl && cl.contains(c)) { e.preventDefault(); ACTIONS[enterMap[c]](e.target); } });
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('card')) { e.preventDefault(); ACTIONS.open(e.target); }
  });
  ['pointerdown', 'touchstart', 'scroll'].forEach(function (ev) {
    window.addEventListener(ev, function () { S.lastActivity = Date.now(); }, { passive: true });
  });
  window.addEventListener('hashchange', function () { S.route = parseRoute(); S.proposal = null; if (!S.locked) render(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      S.hiddenAt = Date.now(); flush();
      document.body.classList.add('veil');
    } else {
      document.body.classList.remove('veil');
      if (!S.locked && S.hiddenAt && Date.now() - S.hiddenAt > HIDDEN_LOCK_MS) lock();
    }
  });
  window.addEventListener('pagehide', flush);
  setInterval(function () {
    var idle = Date.now() - S.lastActivity > (S.settings.autoLockMin || 5) * 60000;
    if (!S.locked && idle) lock();
    // abandoned "change PIN" screen falls back to the normal lock screen
    if (S.locked && idle && S.settings.pinHash && (S.lockMode !== 'enter' || S.changingPin)) {
      S.changingPin = false; S.lockMode = 'enter'; S.pinBuf = ''; S.pinMsg = ''; renderLock();
    }
    checkReminders();
    // refresh overdue markers on the board every minute (only when not typing)
    if (!S.locked && (S.route.view === 'home' || S.route.view === 'handover' || S.route.view === 'bedside') && !modalResolve) {
      var a = document.activeElement;
      if (!a || ['INPUT', 'TEXTAREA', 'SELECT'].indexOf(a.tagName) < 0) render();
    }
  }, 30000);

  // ---------- Boot ----------
  function boot() {
    if (!window.indexedDB || !window.crypto || !crypto.subtle) {
      $('#app').innerHTML = '<div class="lock"><h1>HDU Board</h1><p>This browser cannot store data securely (needs HTTPS + IndexedDB).</p></div>';
      return;
    }
    DB.open().then(function () {
      return Promise.all([DB.get('kv', 'settings'), DB.all('beds'), DB.get('kv', 'bedside')]);
    }).then(function (r) {
      if (r[0]) S.settings = Object.assign(S.settings, r[0]);
      S.bs = Object.assign(emptyBs(), r[2] || {});
      if (!S.bs.shift) S.bs.shift = autoShift();
      var stored = {};
      (r[1] || []).forEach(function (b) { stored[b.id] = b; });
      BEDS.forEach(function (id) { S.beds[id] = normalizeBed(id, stored[id]); });
      S.route = parseRoute();
      S.locked = true;
      S.lockMode = S.settings.pinHash ? 'enter' : 'set1';
      if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(function (p) { S.persisted = p; });
      render();
    }).catch(function (e) {
      $('#app').innerHTML = '<div class="lock"><h1>HDU Board</h1><p>Storage error: ' + esc(e && e.message || e) + '</p></div>';
    });
    if ('serviceWorker' in navigator) {
      var hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) { S.swReg = reg; }).catch(function () {});
      // A new version took over: offer a one-tap reload instead of needing to close the app twice.
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController) { hadController = true; return; }
        S.updateReady = true; if (!S.locked) render();
      });
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden && S.swReg && navigator.onLine) S.swReg.update().catch(function () {});
      });
    }
  }
  boot();
})();
