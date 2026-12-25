// The rounds of Spot the scam: two everyday messages, and one of them is a trap. All of them are made up.
export const ROUNDS = [
  { ask: 'Two texts about a parcel', real: 'Your parcel arrives today between 2 and 4 pm.', scam: 'Your parcel is on hold. Pay $1.99 within one hour.', why: 'The small fee is bait. They want your card number.' },
  { ask: 'Two texts from “your bank”', real: 'New sign-in to your account. Open our app to check it.', scam: 'Your account is locked. Reply with your password.', why: 'A real bank never asks for your password.' },
  { ask: 'Two messages from “your boss”', real: 'Can we move our meeting to 3 pm?', scam: 'I’m in a meeting. Buy five gift cards and send me the codes.', why: 'A rush, a secret and gift cards: call your boss first.' },
  { ask: 'Two web addresses', real: 'yourbank.com/login', scam: 'yourbank.com.login-help.net', why: 'The end of the name counts. This one belongs to login-help.net.' },
  { ask: 'Two codes to scan', real: 'A code printed on a restaurant menu', scam: 'A sticker over the code on a parking meter', why: 'Scammers stick their own code on top of the real one.' },
  { ask: 'Two messages on your computer', real: 'Restart to finish installing updates.', scam: 'Virus found! Call this number now.', why: 'A real warning never gives you a number to call.' },
  { ask: 'Two texts about a security code', real: 'Your code is 481920. Don’t share it with anyone.', scam: 'It’s the IT desk. Send us the code you just got.', why: 'That code is your key. Nobody else needs it.' },
  { ask: 'Two job emails', real: 'Are you free for an interview on Tuesday at 10?', scam: 'You’re hired! Send $200 for your laptop first.', why: 'A real employer never asks you to pay.' }
];
