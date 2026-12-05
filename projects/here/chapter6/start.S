	.section .text.start
	.globl _start
	.type _start, @function
	.option push
	.option norelax
_start:
	call app_main
	li a7, 93
	ecall
1:
	j 1b
	.option pop
	.size _start, .-_start

	.section .note.GNU-stack,"",@progbits
