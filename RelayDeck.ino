// Five momentary push buttons on an Uno. D2..D6 to GND. Built-in pull-ups.
const byte pins[] = {2,3,4,5,6}; // right, up, down, left, hold
bool stable[5] = {}, lastRaw[5] = {};
unsigned long changedAt[5] = {}, ledUntil = 0;
char buffer[72];
byte lengthIn = 0;
bool lit = false;

void setup(){
  for(byte i=0;i<5;i++) pinMode(pins[i], INPUT_PULLUP);
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("READY");
}
void loop(){
  unsigned long now = millis();
  for(byte i=0;i<5;i++){
    bool active = digitalRead(pins[i]) == LOW;
    if(active != lastRaw[i]){
      changedAt[i] = now;
      lastRaw[i] = active;
    }
    if(now - changedAt[i] >= 25 && stable[i] != active){
      stable[i] = active;
      if(active){
        Serial.print("BTN,");
        Serial.println(i);
      }
    }
  }
  while(Serial.available()){
    char ch=Serial.read();
    if(ch=='\n'){
      buffer[lengthIn]=0;
      if(!strncmp(buffer,"HUD,",4)){
        unsigned int duration = strstr(buffer,",DOCK") ? 1400 :
          strstr(buffer,",HIT") ? 850 : strstr(buffer,",COIN") ? 450 : 65;
        digitalWrite(LED_BUILTIN,HIGH);
        lit=true;
        ledUntil=now+duration;
      }
      lengthIn=0;
    } else if(lengthIn < sizeof(buffer)-1) buffer[lengthIn++]=ch;
  }
  if(lit && (long)(now-ledUntil)>=0){
    digitalWrite(LED_BUILTIN,LOW);
    lit=false;
  }
}
