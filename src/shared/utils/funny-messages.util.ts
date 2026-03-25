/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

export const FUNNY_LOW_BALANCE_MESSAGES = [
  "🚗 Ride Alert! A ride could've been yours, but your wallet is running on empty at ₹{balance}. Recharge to catch the next one! 💸",
  "🎯 Missed Opportunity! Your wallet (₹{balance}) said 'Not today!' to a ride request. Top up and get back in the game! 🏁",
  "💰 Oops! A ride just passed by, but your wallet balance (₹{balance}) was taking a nap. Wake it up with a recharge! 😴",
  "🚦 Red Light! Your wallet (₹{balance}) stopped you from getting a ride. Recharge for a green signal! 🟢",
  "🎭 Drama Alert! A ride wanted you, but your wallet (₹{balance}) played hard to get. Recharge for a happy reunion! 💕",
  "⛽ Fuel Alert! Your wallet (₹{balance}) is running on reserve. Time to refuel and hit the road! 🚗💨",
  "🚨 Wallet Alert! Your balance is lower than a speed breaker at ₹{balance}. Time to recharge and cruise! 💸",
  "🔋 Low Battery... I mean Balance! Only ₹{balance} remaining. Charge up before you're stuck in neutral! ⚡",
  "⚠️ Balance Alert! ₹{balance} left - that's barely enough for fuel! ⛽ Recharge to keep the rides rolling! 🚗",
  "🏎️ Pit Stop Needed! Your wallet (₹{balance}) needs a quick recharge. Top up and race back to earning! 🏁",
];

export function getRandomFunnyMessage(balance: number | string): string {
  const randomIndex = Math.floor(Math.random() * FUNNY_LOW_BALANCE_MESSAGES.length);
  const balanceNum = typeof balance === 'number' ? balance : parseFloat(balance) || 0;
  return FUNNY_LOW_BALANCE_MESSAGES[randomIndex].replace('{balance}', balanceNum.toFixed(2));
}
