Add-Type -AssemblyName System.Speech
$ru=[System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() | Where-Object {$_.Culture.Name -eq 'ru-RU'} | Select-Object -First 1
if(!$ru){throw 'ru-RU missing'}
$e=[System.Speech.Recognition.SpeechRecognitionEngine]::new($ru)
try{
 $choices=[System.Speech.Recognition.Choices]::new([string[]]@('Кайдзен включи рабочий режим','Кайдзен включи игровой режим','Кайдзен включи режим разработки'))
 $builder=[System.Speech.Recognition.GrammarBuilder]::new()
 $builder.Culture=$ru.Culture
 $builder.Append($choices)
 $e.LoadGrammar([System.Speech.Recognition.Grammar]::new($builder))
 $e.SetInputToDefaultAudioDevice()
 $answer=$e.Recognize([TimeSpan]::FromSeconds(7))
 if($answer -and $answer.Confidence -ge 0.72){$answer.Text}
}finally{$e.Dispose()}
