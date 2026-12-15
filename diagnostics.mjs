export const isDiagnostic = question => /совет|почему|диагност|тормоз|лага|фриз|производительност|фпс|\bfps\b|памят|оперативк|озу|\bram\b|процессор|\bcpu\b|gpu|видеокарт|\bssd\b|диск|схем. питани|характеристик|желез|конфигурац|температур|спецификац|нагрузк|систем[ауые]|пк|компьютер|ноутбук/i.test(question)

export function describeDiagnostics(stats, snapshot, question) {
 const lines = [
  'CPU ' + (stats.cpu == null ? '—' : stats.cpu + '%') + ' · RAM ' + (stats.ram == null ? '—' : stats.ram + '%') + ' из ' + stats.total + ' ГБ',
  [snapshot?.windows, snapshot?.cpuModels?.join(', ') || stats.model, snapshot?.gpuModels?.join(', ') || stats.video].filter(Boolean).join(' · ')
 ]
 if (!snapshot) lines.push('Подробные данные Windows сейчас недоступны.')
 if (snapshot?.topCPU?.length) lines.push('Нагрузка ЦП за короткий замер · ' + snapshot.topCPU.map(p => p.name + ' ' + p.percent + '%').join(', '))
 if (snapshot?.topRAM?.length) lines.push('Память процессов · ' + snapshot.topRAM.map(p => p.name + ' ' + p.mb + ' МБ').join(', '))
 if (snapshot?.disks?.length) lines.push('Свободное место · ' + snapshot.disks.map(d => d.drive + ' ' + d.freeGB + ' / ' + d.sizeGB + ' ГБ').join(', '))
 if (snapshot?.power) lines.push('Схема питания · ' + snapshot.power)
 if (stats.ram >= 85) lines.push('Память почти заполнена. Проверь приложения в начале списка.')
 if (stats.cpu >= 80) lines.push('В момент замера нагрузка CPU высокая. Повтори проверку при торможении, чтобы сравнить процессы.')
 if (snapshot?.disks?.some(d => d.drive === snapshot.systemDrive && d.freeGB < 10)) lines.push('На системном диске меньше 10 ГБ свободного места.')
 if (/температур|фпс|\bfps\b/i.test(question)) lines.push('Этот замер не содержит температуры и игрового FPS.')
 return lines.filter(Boolean).join('\n')
}
