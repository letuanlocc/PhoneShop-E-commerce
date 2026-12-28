// const isZapTest = process.env.NODE_ENV !== 'production' && process.env.ZAP_TEST === 'true';
export const isZapTest = false;

export const getLimit = (normalLimit: number, zapLimit: number) =>
  isZapTest ? zapLimit : normalLimit;