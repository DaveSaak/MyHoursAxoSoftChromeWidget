function minutesToString(minutes, showSign) {
    let sign = Math.sign(minutes);

    minutes = Math.abs(minutes);

    let duration = moment.duration(minutes, 'minutes');
    let minutesString = (duration.days() * 24) + duration.hours() + ':' + duration.minutes().toString().padStart(2, '0');

    //console.log('format minutes: ' + minutes + ' -> ' + minutesString);

    if (sign < 0) {
        minutesString = "-" + minutesString;
    }
    else if (showSign) {
        minutesString = "+" + minutesString;
    }
    return minutesString;

    //return (Math.round(minutes / 60 * 100) / 100) + "h";
}

function numberToIndex(num, length) {
    if (!num) {
        return 0;
    }
    return num % length;
}

function themeColor(token, alpha) {
    const hex = getComputedStyle(document.body).getPropertyValue(token).trim() || '#2589BF';
    if (alpha === undefined) {
        return hex;
    }
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
