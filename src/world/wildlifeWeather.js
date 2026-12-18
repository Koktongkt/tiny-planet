// Stop encounters as soon as rain starts, including the weather fade.
export function shelter(time){
  return time.rain>.08 || /rain|storm|drizzle/.test(time.kind)
}
