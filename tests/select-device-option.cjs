module.exports=async function selectDeviceOption(card,key,value){
  const option=`button[data-choice-key=${JSON.stringify(key)}][data-choice-value=${JSON.stringify(value)}]:visible`;
  if(!await card.locator(option).count())await card.locator(`[data-choice-open=${JSON.stringify(key)}]`).click();
  await card.locator(option).click();
};
