export const formatUSD = (value) => {
	const n = Number(value);
	if (!Number.isFinite(n)) return "0.00";
	return n.toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});
};

export const numberToWords = (num) => {
	if (num === 0) return "zero";

	const ones = [
		"",
		"one",
		"two",
		"three",
		"four",
		"five",
		"six",
		"seven",
		"eight",
		"nine",
		"ten",
		"eleven",
		"twelve",
		"thirteen",
		"fourteen",
		"fifteen",
		"sixteen",
		"seventeen",
		"eighteen",
		"nineteen",
	];

	const tens = [
		"",
		"",
		"twenty",
		"thirty",
		"forty",
		"fifty",
		"sixty",
		"seventy",
		"eighty",
		"ninety",
	];

	const scales = ["", "thousand", "million", "billion"];

	function convertHundreds(n) {
		let result = "";

		if (n >= 100) {
			result += ones[Math.floor(n / 100)] + " hundred";
			n %= 100;
			if (n > 0) result += " ";
		}

		if (n >= 20) {
			result += tens[Math.floor(n / 10)];
			if (n % 10 > 0) {
				result += "-" + ones[n % 10];
			}
		} else if (n > 0) {
			result += ones[n];
		}

		return result;
	}

	const words = [];
	let scaleIndex = 0;

	while (num > 0) {
		const chunk = num % 1000;
		if (chunk > 0) {
			let chunkWords = convertHundreds(chunk);
			if (scales[scaleIndex]) {
				chunkWords += " " + scales[scaleIndex];
			}
			words.unshift(chunkWords);
		}
		num = Math.floor(num / 1000);
		scaleIndex++;
	}

	return words.join(" ").trim();
};
